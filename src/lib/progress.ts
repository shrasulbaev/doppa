// Изменения хранятся в порядке действий ученика. При конфликте их можно
// применить к свежей версии с другого телефона, не заменяя её старой копией.
import { starsFor } from './lesson.ts';
import { activity, award, claim, equip, mergeJourney, purchase, record, type Slot } from './journey.ts';
import { buyHeart, dayKey, heartsNow, MAX_HEARTS, repairStreak, reward, type Reward } from './rules.ts';
import type { AvatarId, Progress } from './types';

export function newProgress(name: string, avatar: AvatarId): Progress {
  return {
    name, avatar, xp: 0, streak: 0, lastActiveOn: null,
    hearts: MAX_HEARTS, heartsUpdatedAt: Date.now(), levels: {}, stories: {},
  };
}

export type Change = (
  | { kind: 'import'; value: Progress }
  | { kind: 'purchase'; id: string }
  | { kind: 'equip'; slot: Slot; id: string }
  | { kind: 'claim'; id: string; date: string }
  | { kind: 'teacher'; avatar: AvatarId }
  | { kind: 'test'; unlock: boolean }
  | { kind: 'heart' | 'buy' | 'repair' }
  | { kind: 'mistake' | 'clear'; key: string }
  | { kind: 'level'; id: string; mistakes: number }
  | { kind: 'review'; mistakes: number }
  | { kind: 'story'; id: string }
) & { at: number };

/** Объединение гостя и существующего аккаунта не начисляет награду за один урок дважды. */
export function mergeProgress(account: Progress | null, guest: Progress): Progress {
  if (!account) return guest;
  const levels = { ...account.levels };
  for (const [id, entry] of Object.entries(guest.levels)) {
    const prev = levels[id];
    levels[id] = !prev ? entry : {
      stars: Math.max(prev.stars, entry.stars),
      completedAt: Date.parse(prev.completedAt) > Date.parse(entry.completedAt) ? prev.completedAt : entry.completedAt,
    };
  }
  const mistakes = { ...account.mistakes };
  for (const [key, at] of Object.entries(guest.mistakes ?? {})) mistakes[key] = Math.max(mistakes[key] ?? 0, at);
  const a = account.day, b = guest.day;
  const day = !a ? b : !b ? a : a.date !== b.date ? (a.date > b.date ? a : b) : {
    date: a.date, earned: Math.max(a.earned, b.earned), repeats: Math.max(a.repeats, b.repeats), goal: a.goal || b.goal,
  };
  const latest = (guest.lastActiveOn ?? '') > (account.lastActiveOn ?? '') ? guest : account;
  const life = guest.heartsUpdatedAt > account.heartsUpdatedAt ? guest : account;
  return {
    ...account, levels, mistakes, day, journey: mergeJourney(account, guest), stories: { ...guest.stories, ...account.stories },
    hearts: life.hearts, heartsUpdatedAt: life.heartsUpdatedAt,
    xp: Math.max(account.xp, guest.xp), lastActiveOn: latest.lastActiveOn,
    streak: account.lastActiveOn === guest.lastActiveOn ? Math.max(account.streak, guest.streak) : latest.streak,
  };
}

export function applyChange(p: Progress | null, op: Change): { progress: Progress; reward?: Reward } {
  const result = reduceChange(p, op);
  let next = result.progress;
  if (next === p) return result;
  if (p && (result.reward || next.xp < p.xp)) {
    const date = dayKey(new Date(op.at));
    const day = activity(p, date);
    if (result.reward) {
      day.earned += result.reward.total;
      if (op.kind === 'story') day.stories++;
      if (op.kind === 'level' || op.kind === 'review') {
        day.lessons++;
        if (op.mistakes === 0) day.perfect++;
        if (op.kind === 'level' && op.id.startsWith('w-')) day.writing++;
      }
    } else {
      day.spent += p.xp - next.xp;
    }
    next = record(next, date, day);
  }
  if (result.reward || op.kind === 'import' || op.kind === 'purchase' || op.kind === 'claim') {
    next = award(p, next);
  }
  return { ...result, progress: next };
}

function reduceChange(p: Progress | null, op: Change): { progress: Progress; reward?: Reward } {
  if (op.kind === 'import') return { progress: mergeProgress(p, op.value) };
  if (!p) throw new Error('Нет исходного профиля для сохранённых изменений');
  const now = new Date(op.at);
  switch (op.kind) {
    case 'claim': return { progress: op.date === dayKey(now) ? claim(p, op.date, op.id) : p };
    case 'purchase': return { progress: purchase(p, op.id) };
    case 'equip': return { progress: equip(p, op.slot, op.id) };
    case 'teacher': return { progress: { ...p, avatar: op.avatar } };
    case 'test': return { progress: { ...p, unlockAll: op.unlock } };
    case 'buy':
    case 'repair': {
      const patch = op.kind === 'buy' ? buyHeart(p, op.at) : repairStreak(p, now);
      return { progress: patch ? { ...p, ...patch } : p };
    }
    case 'heart': {
      const cur = heartsNow(p, op.at);
      return { progress: { ...p, hearts: Math.max(0, cur.hearts - 1), heartsUpdatedAt: cur.heartsUpdatedAt } };
    }
    case 'mistake':
    case 'clear': {
      const mistakes = { ...p.mistakes };
      if ((mistakes[op.key] ?? 0) > op.at) return { progress: p };
      if (op.kind === 'clear') delete mistakes[op.key];
      else mistakes[op.key] = op.at;
      return { progress: { ...p, mistakes } };
    }
    case 'level':
    case 'review':
    case 'story': {
      if (op.kind === 'story' && p.stories[op.id]) return { progress: p };
      const kind = op.kind === 'story' ? 'story' : op.kind === 'level' && !p.levels[op.id] ? 'new' : 'repeat';
      const r = reward(p, now, kind, op.kind === 'story' ? null : op.mistakes);
      const progress: Progress = { ...p, ...r.patch };
      // Запоздавшее действие с другого устройства не должно откатывать текущий день.
      if (p.lastActiveOn && p.lastActiveOn > r.patch.lastActiveOn) {
        progress.lastActiveOn = p.lastActiveOn;
        progress.streak = p.streak;
        progress.day = p.day;
      }
      const completedAt = now.toISOString();
      if (op.kind === 'level') {
        const old = p.levels[op.id];
        progress.levels = { ...p.levels, [op.id]: {
          stars: Math.max(starsFor(op.mistakes), old?.stars ?? 0),
          completedAt: old && Date.parse(old.completedAt) > op.at ? old.completedAt : completedAt,
        } };
      } else if (op.kind === 'story') {
        progress.stories = { ...p.stories, [op.id]: { completedAt } };
      }
      return { progress, reward: r.reward };
    }
  }
}
