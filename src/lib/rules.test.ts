/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DAILY_GOAL, GOAL_BONUS, HEART_PRICE, HEART_REFILL_MS, MAX_HEARTS, PERFECT_BONUS, REPEAT_REWARDS_PER_DAY, STREAK_REPAIR_PRICE,
  STREAK_WEEK_BONUS, XP_FIRST_PASS, XP_REPEAT, XP_STORY, buyHeart, dayStats, repairStreak, repairableStreak, reward, bumpStreak, dailyIndex, currentLevelIndex, currentStreak, heartsNow, levelStates, nextHeartIn,
} from './rules.ts';

const day = (s: string) => new Date(`${s}T12:00:00`);

test('серия растёт на следующий день и сгорает после пропуска', () => {
  assert.deepEqual(bumpStreak({ streak: 0, lastActiveOn: null }, day('2026-10-20')), { streak: 1, lastActiveOn: '2026-10-20' });
  assert.equal(bumpStreak({ streak: 3, lastActiveOn: '2026-10-20' }, day('2026-10-20')).streak, 3);
  assert.equal(bumpStreak({ streak: 3, lastActiveOn: '2026-10-20' }, day('2026-10-21')).streak, 4);
  assert.equal(bumpStreak({ streak: 3, lastActiveOn: '2026-10-20' }, day('2026-10-23')).streak, 1);
  assert.equal(currentStreak({ streak: 3, lastActiveOn: '2026-10-20' }, day('2026-10-21')), 3);
  assert.equal(currentStreak({ streak: 3, lastActiveOn: '2026-10-20' }, day('2026-10-22')), 0);
});

test('серия переходит через границу месяца', () => {
  assert.equal(bumpStreak({ streak: 5, lastActiveOn: '2026-10-31' }, day('2026-11-01')).streak, 6);
});

test('гранаты восстанавливаются по одному', () => {
  const t0 = 1_000_000;
  assert.equal(heartsNow({ hearts: 2, heartsUpdatedAt: t0 }, t0 + HEART_REFILL_MS - 1).hearts, 2);
  const one = heartsNow({ hearts: 2, heartsUpdatedAt: t0 }, t0 + HEART_REFILL_MS + 5);
  assert.deepEqual(one, { hearts: 3, heartsUpdatedAt: t0 + HEART_REFILL_MS });
  assert.equal(heartsNow({ hearts: 0, heartsUpdatedAt: t0 }, t0 + 99 * HEART_REFILL_MS).hearts, MAX_HEARTS);
  assert.equal(nextHeartIn({ hearts: 4, heartsUpdatedAt: t0 }, t0 + 1000), HEART_REFILL_MS - 1000);
  assert.equal(nextHeartIn({ hearts: MAX_HEARTS, heartsUpdatedAt: t0 }, t0), 0);
});

test('текущий уровень — первый непройденный', () => {
  assert.equal(currentLevelIndex(['a', 'b', 'c'], {}), 0);
  assert.equal(currentLevelIndex(['a', 'b', 'c'], { a: 1 }), 1);
  assert.equal(currentLevelIndex(['a', 'b'], { a: 1, b: 1 }), 2);
});

test('новый уровень позади не откатывает ученика назад, а просто открыт', () => {
  assert.deepEqual(levelStates(['a', 'b', 'c', 'd'], {}), { cur: 0, states: ['cur', 'lock', 'lock', 'lock'] });
  assert.deepEqual(levelStates(['a', 'g', 'b', 'c'], { a: 1, b: 1 }), { cur: 3, states: ['done', 'open', 'done', 'cur'] });
  assert.deepEqual(levelStates(['a', 'g', 'b'], { a: 1, b: 1 }), { cur: 1, states: ['done', 'cur', 'done'] });
  assert.deepEqual(levelStates(['a', 'b'], { a: 1, b: 1 }).cur, 2);
  assert.deepEqual(levelStates(['a', 'b', 'c'], { a: 1 }, true).states, ['done', 'cur', 'open']);
});

test('пословица дня меняется раз в сутки и идёт по кругу', () => {
  assert.equal(dailyIndex(new Date('2026-10-23T00:05:00'), 24), dailyIndex(new Date('2026-10-23T23:55:00'), 24));
  assert.equal((dailyIndex(day('2026-10-23'), 24) + 1) % 24, dailyIndex(day('2026-10-24'), 24));
  assert.equal(dailyIndex(day('2025-06-01'), 24) >= 0, true);
  assert.equal(dailyIndex(day('2026-10-23'), 0), 0);
});

const fresh = { xp: 0, streak: 0, lastActiveOn: null };

test('награда: новый уровень, бонус без ошибок, история', () => {
  const r1 = reward(fresh, day('2026-12-23'), 'new', 2);
  assert.deepEqual(r1.reward, { base: XP_FIRST_PASS, perfect: 0, streak: 0, goal: 0, total: XP_FIRST_PASS });
  assert.equal(r1.patch.xp, XP_FIRST_PASS);
  assert.equal(r1.patch.streak, 1);
  assert.equal(reward(fresh, day('2026-12-23'), 'new', 0).reward.perfect, PERFECT_BONUS);
  assert.equal(reward(fresh, day('2026-12-23'), 'story', null).reward.total, XP_STORY);
});

test('цель дня: бонус один раз, на следующий день счёт с нуля', () => {
  let p: Parameters<typeof reward>[0] = fresh;
  const d = day('2026-12-23');
  p = { ...p, ...reward(p, d, 'new', 1).patch }; // 20
  const second = reward(p, d, 'new', 1); // 40 ≥ 30
  assert.equal(second.reward.goal, GOAL_BONUS);
  assert.equal(second.patch.day.earned, 2 * XP_FIRST_PASS + GOAL_BONUS);
  p = { ...p, ...second.patch };
  assert.equal(reward(p, d, 'new', 1).reward.goal, 0);
  assert.equal(p.xp, 2 * XP_FIRST_PASS + GOAL_BONUS);
  assert.deepEqual(dayStats(p, day('2026-12-24')), { date: '2026-12-24', earned: 0, repeats: 0, goal: false });
  assert.ok(DAILY_GOAL > XP_FIRST_PASS, 'одного урока для цели мало');
});

test('повторы приносят абрикосы ограниченное число раз в день', () => {
  let p: Parameters<typeof reward>[0] = { ...fresh, day: { date: '2026-12-23', earned: 0, repeats: 0, goal: true } };
  const d = day('2026-12-23');
  let sum = 0;
  for (let k = 0; k < REPEAT_REWARDS_PER_DAY + 5; k++) {
    const r = reward(p, d, 'repeat', 1);
    sum += r.reward.base;
    p = { ...p, ...r.patch };
  }
  assert.equal(sum, REPEAT_REWARDS_PER_DAY * XP_REPEAT);
  assert.equal(reward(p, d, 'repeat', 0).reward.perfect, 0, 'без базовой награды нет и бонуса');
  assert.equal(reward(p, day('2026-12-24'), 'repeat', 1).reward.base, XP_REPEAT);
});

test('бонус за 7 дней подряд выдаётся один раз в седьмой день', () => {
  const p = { xp: 0, streak: 6, lastActiveOn: '2026-12-22' };
  const r = reward(p, day('2026-12-23'), 'new', 1);
  assert.equal(r.patch.streak, 7);
  assert.equal(r.reward.streak, STREAK_WEEK_BONUS);
  assert.equal(reward({ ...p, ...r.patch }, day('2026-12-23'), 'new', 1).reward.streak, 0);
  assert.equal(reward({ xp: 0, streak: 13, lastActiveOn: '2026-12-22' }, day('2026-12-23'), 'new', 1).reward.streak, STREAK_WEEK_BONUS);
  assert.equal(reward({ xp: 0, streak: 7, lastActiveOn: '2026-12-22' }, day('2026-12-23'), 'new', 1).reward.streak, 0);
});

test('гранат за абрикосы', () => {
  const t0 = 1_000_000;
  assert.equal(buyHeart({ xp: HEART_PRICE - 1, hearts: 0, heartsUpdatedAt: t0 }, t0), null);
  assert.equal(buyHeart({ xp: 100, hearts: MAX_HEARTS, heartsUpdatedAt: t0 }, t0), null);
  assert.deepEqual(buyHeart({ xp: 100, hearts: 0, heartsUpdatedAt: t0 }, t0 + 1000), { xp: 100 - HEART_PRICE, hearts: 1, heartsUpdatedAt: t0 });
  // Таймер роста не сбивается, а на последнем гранате останавливается
  assert.deepEqual(buyHeart({ xp: 100, hearts: MAX_HEARTS - 1, heartsUpdatedAt: t0 }, t0 + 5), { xp: 100 - HEART_PRICE, hearts: MAX_HEARTS, heartsUpdatedAt: t0 + 5 });
});

test('спасение серии после одного пропущенного дня', () => {
  const p = { xp: 80, streak: 12, lastActiveOn: '2026-12-21' };
  assert.equal(repairableStreak(p, day('2026-12-23')), 12);
  assert.equal(repairableStreak(p, day('2026-12-22')), 0, 'вчера занимался — спасать нечего');
  assert.equal(repairableStreak(p, day('2026-12-24')), 0, 'пропущено два дня — серия сгорела');
  const fixed = repairStreak(p, day('2026-12-23'));
  assert.deepEqual(fixed, { xp: 80 - STREAK_REPAIR_PRICE, lastActiveOn: '2026-12-22' });
  const after = { ...p, ...fixed! };
  assert.equal(currentStreak(after, day('2026-12-23')), 12);
  assert.equal(bumpStreak(after, day('2026-12-23')).streak, 13);
  assert.equal(repairStreak({ ...p, xp: STREAK_REPAIR_PRICE - 1 }, day('2026-12-23')), null);
  assert.equal(repairStreak({ ...p, lastActiveOn: '2026-12-31' }, day('2027-01-02'))?.lastActiveOn, '2027-01-01');
});
