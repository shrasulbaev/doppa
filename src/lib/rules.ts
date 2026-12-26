// Правила наград: серия (пиала), жизни (гранаты), опыт (абрикосы).
import type { DayStats, Progress } from './types';

export const MAX_HEARTS = 5;
/** Один гранат восстанавливается за это время */
export const HEART_REFILL_MS = 30 * 60 * 1000;
export const XP_FIRST_PASS = 20;
export const XP_REPEAT = 5;
export const XP_STORY = 5;
/** Цель дня: столько абрикосов собрать за день */
export const DAILY_GOAL = 30;
/** Награда за выполненную цель дня */
export const GOAL_BONUS = 10;
/** Бонус за урок без ошибок */
export const PERFECT_BONUS = 5;
/** Сколько повторов в день приносят абрикосы; дальше повторять можно, но без награды */
export const REPEAT_REWARDS_PER_DAY = 10;
/** Бонус за каждые 7 дней серии подряд */
export const STREAK_WEEK = 7;
export const STREAK_WEEK_BONUS = 20;
/** Цена одного граната в абрикосах */
export const HEART_PRICE = 30;
/** Цена спасения серии после одного пропущенного дня */
export const STREAK_REPAIR_PRICE = 50;

export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

/** Серия, которую видит человек сегодня: сгорает, если вчера не занимался. */
export function currentStreak(p: Pick<Progress, 'streak' | 'lastActiveOn'>, now: Date): number {
  if (!p.lastActiveOn) return 0;
  return daysBetween(p.lastActiveOn, dayKey(now)) <= 1 ? p.streak : 0;
}

/** Серия после занятия сегодня. */
export function bumpStreak(p: Pick<Progress, 'streak' | 'lastActiveOn'>, now: Date) {
  const today = dayKey(now);
  if (!p.lastActiveOn) return { streak: 1, lastActiveOn: today };
  const gap = daysBetween(p.lastActiveOn, today);
  if (gap <= 0) return { streak: Math.max(1, p.streak), lastActiveOn: today };
  if (gap === 1) return { streak: p.streak + 1, lastActiveOn: today };
  return { streak: 1, lastActiveOn: today };
}

/** Сколько гранатов сейчас, с учётом восстановления по времени. */
export function heartsNow(p: Pick<Progress, 'hearts' | 'heartsUpdatedAt'>, nowMs: number) {
  if (p.hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, heartsUpdatedAt: nowMs };
  const gained = Math.floor((nowMs - p.heartsUpdatedAt) / HEART_REFILL_MS);
  if (gained <= 0) return { hearts: p.hearts, heartsUpdatedAt: p.heartsUpdatedAt };
  const hearts = Math.min(MAX_HEARTS, p.hearts + gained);
  return { hearts, heartsUpdatedAt: hearts >= MAX_HEARTS ? nowMs : p.heartsUpdatedAt + gained * HEART_REFILL_MS };
}

/** Через сколько мс восстановится следующий гранат (0, если полные). */
export function nextHeartIn(p: Pick<Progress, 'hearts' | 'heartsUpdatedAt'>, nowMs: number): number {
  const cur = heartsNow(p, nowMs);
  if (cur.hearts >= MAX_HEARTS) return 0;
  return HEART_REFILL_MS - ((nowMs - cur.heartsUpdatedAt) % HEART_REFILL_MS);
}

/** Индекс первого непройденного уровня (или длина списка, если всё пройдено). */
export function currentLevelIndex(levelIds: string[], done: Record<string, unknown>): number {
  const i = levelIds.findIndex((id) => !done[id]);
  return i < 0 ? levelIds.length : i;
}

export type LevelState = 'done' | 'cur' | 'open' | 'lock';

/**
 * Состояния уровней по всему курсу. Текущий — первый непройденный после самого дальнего пройденного,
 * поэтому новый уровень, добавленный позади, не откатывает ученика назад, а просто открыт.
 * С unlockAll (тестовая учётка) открыты все уровни.
 */
export function levelStates(levelIds: string[], done: Record<string, unknown>, unlockAll = false, preview: (id: string) => boolean = () => false): { cur: number; states: LevelState[] } {
  let last = -1;
  levelIds.forEach((id, i) => { if (done[id] && !preview(id)) last = i; });
  let cur = levelIds.findIndex((id, i) => i > last && !done[id]);
  if (cur < 0) cur = levelIds.findIndex((id) => !done[id]);
  if (cur < 0) cur = levelIds.length;
  const states = levelIds.map((id, i): LevelState =>
    done[id] ? 'done' : i === cur ? 'cur' : i < cur || unlockAll || preview(id) ? 'open' : 'lock');
  return { cur, states };
}

/** Номер «записи дня» из n: меняется в полночь, идёт по кругу. */
export function dailyIndex(now: Date, n: number): number {
  if (n <= 0) return 0;
  const days = daysBetween('2026-01-01', dayKey(now));
  return ((days % n) + n) % n;
}

/** Счёт сегодняшнего дня: в полночь начинается заново. */
export function dayStats(p: Pick<Progress, 'day'>, now: Date): DayStats {
  const date = dayKey(now);
  return p.day?.date === date ? p.day : { date, earned: 0, repeats: 0, goal: false };
}

export type RewardKind = 'new' | 'repeat' | 'story';

/** Из чего сложилась награда за занятие */
export type Reward = { base: number; perfect: number; streak: number; goal: number; total: number };

type RewardInput = Pick<Progress, 'xp' | 'streak' | 'lastActiveOn' | 'day'>;

/**
 * Награда за занятие: базовые абрикосы, бонус без ошибок, бонус за неделю серии, бонус за цель дня.
 * mistakes = null, если ошибок в занятии не бывает (история).
 */
export function reward(p: RewardInput, now: Date, kind: RewardKind, mistakes: number | null) {
  const day = { ...dayStats(p, now) };
  let base = kind === 'new' ? XP_FIRST_PASS : kind === 'story' ? XP_STORY : 0;
  if (kind === 'repeat') {
    if (day.repeats < REPEAT_REWARDS_PER_DAY) base = XP_REPEAT;
    day.repeats += 1;
  }
  const perfect = base > 0 && mistakes === 0 ? PERFECT_BONUS : 0;
  const s = bumpStreak(p, now);
  const firstToday = p.lastActiveOn !== s.lastActiveOn;
  const streak = firstToday && s.streak % STREAK_WEEK === 0 ? STREAK_WEEK_BONUS : 0;
  day.earned += base + perfect + streak;
  let goal = 0;
  if (!day.goal && day.earned >= DAILY_GOAL) {
    goal = GOAL_BONUS;
    day.goal = true;
    day.earned += goal;
  }
  const total = base + perfect + streak + goal;
  return {
    patch: { xp: p.xp + total, streak: s.streak, lastActiveOn: s.lastActiveOn, day },
    reward: { base, perfect, streak, goal, total } satisfies Reward,
  };
}

/** Купить гранат за абрикосы. null, если не хватает абрикосов или гранаты полные. */
export function buyHeart(p: Pick<Progress, 'xp' | 'hearts' | 'heartsUpdatedAt'>, nowMs: number) {
  const cur = heartsNow(p, nowMs);
  if (cur.hearts >= MAX_HEARTS || p.xp < HEART_PRICE) return null;
  const hearts = cur.hearts + 1;
  return { xp: p.xp - HEART_PRICE, hearts, heartsUpdatedAt: hearts >= MAX_HEARTS ? nowMs : cur.heartsUpdatedAt };
}

/** Серию можно спасти: пропущен ровно один день, а сегодня ещё не занимался. Возвращает, сколько дней спасаем. */
export function repairableStreak(p: Pick<Progress, 'streak' | 'lastActiveOn'>, now: Date): number {
  if (!p.lastActiveOn || p.streak <= 0) return 0;
  return daysBetween(p.lastActiveOn, dayKey(now)) === 2 ? p.streak : 0;
}

/** Спасти серию за абрикосы: пропущенный день засчитывается. null, если нельзя. */
export function repairStreak(p: Pick<Progress, 'xp' | 'streak' | 'lastActiveOn'>, now: Date) {
  if (!repairableStreak(p, now) || p.xp < STREAK_REPAIR_PRICE) return null;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
  return { xp: p.xp - STREAK_REPAIR_PRICE, lastActiveOn: dayKey(yesterday) };
}
