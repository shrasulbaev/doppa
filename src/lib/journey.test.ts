/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { achievements, activity, dailyMissions, equipped, week } from './journey.ts';
import { applyChange, mergeProgress, newProgress } from './progress.ts';
import { dayKey } from './rules.ts';
import type { Progress } from './types.ts';

const now = new Date(2026, 11, 31, 23, 59);
const at = now.getTime(), date = dayKey(now), tomorrow = at + 60_000;
const start = () => ({ ...newProgress('Алия', 'raihan'), heartsUpdatedAt: at });
const level = { kind: 'level', id: 'k1-2', mistakes: 0, at } as const;
const sunset = { kind: 'purchase', id: 'sunset', at } as const;
const claim = { kind: 'claim', id: 'perfect', date, at } as const;
const has = (p: Progress, id: string) => achievements(p).find(m => m.id === id)?.unlocked;

test('задания требуют участия, выдаются один раз, не заменяют цель дня и обновляются в полночь', () => {
  const p = start();
  assert.equal(applyChange(p, claim).progress, p);
  const one = applyChange(p, level).progress;
  assert.equal(one.xp, 25);
  const paid = applyChange(one, claim).progress;
  assert.equal(paid.xp, 30);
  assert.equal(paid.day?.earned, 25);
  assert.equal(paid.day?.goal, false);
  assert.equal(applyChange(paid, claim).progress, paid);
  assert.equal(applyChange(one, { ...claim, at: tomorrow }).progress, one);
  const two = applyChange(paid, { ...level, id: 'w-trace-1', mistakes: 2 }).progress;
  assert.equal(two.day?.goal, true);
  assert.equal(two.xp, 60);
  const all = dailyMissions(two, date).reduce((s, m) => applyChange(s, { ...claim, id: m.id }).progress, two);
  assert.equal(all.xp, 75);
  assert.equal(has(all, 'daily'), true);
  assert.equal(has(all, 'pen'), true);
  assert.equal(dailyMissions(all, '2027-01-01').every(m => !m.claimed && !m.ready && !m.count), true);
  assert.equal(activity(all, date).earned, 75);
});

test('базар проверяет цены и владельца, снимает оформление бесплатно и не допускает повторного списания', () => {
  const p = start();
  assert.equal(applyChange(p, sunset).progress, p);
  const full = { ...p, xp: 100 };
  assert.equal(applyChange(full, { ...sunset, id: 'unknown' }).progress, full);
  const on = { kind: 'equip', slot: 'sky', id: 'sunset', at } as const;
  assert.equal(applyChange(full, on).progress, full);
  const bought = applyChange(full, sunset).progress;
  assert.equal(bought.xp, 60);
  assert.equal(activity(bought, date).spent, 40);
  assert.equal(has(bought, 'bazaar'), true);
  assert.equal(equipped(bought, 'sky')?.id, 'sunset');
  assert.equal(applyChange(bought, sunset).progress, bought);
  assert.equal(applyChange(bought, { ...on, slot: 'frame' }).progress, bought);
  const off = applyChange(bought, { ...on, id: '' }).progress;
  assert.equal(equipped(off, 'sky'), undefined);
  assert.deepEqual(applyChange(off, on).progress, bought);
  const framed = applyChange(bought, { ...sunset, id: 'ruby' }).progress;
  assert.equal(framed.xp, 10);
  assert.equal(activity(framed, date).spent, 90);
  assert.equal(equipped(framed, 'frame')?.id, 'ruby');
});

test('статистика учитывает повтор, работу над ошибками, первую историю, гранаты и спасение серии', () => {
  const p = { ...start(), lastActiveOn: '2026-12-29', streak: 7, xp: 80, hearts: 4 };
  const repaired = applyChange(p, { kind: 'repair', at }).progress;
  const b = applyChange(repaired, { kind: 'buy', at }).progress;
  assert.equal(b.xp, 0);
  assert.equal(b.hearts, 5);
  assert.equal(activity(b, date).spent, 80);
  const story = { kind: 'story', id: 'one', at } as const;
  const s = applyChange(b, story).progress;
  assert.equal(applyChange(s, story).progress, s);
  const a = applyChange(applyChange(s, level).progress, { ...level, mistakes: 1 }).progress;
  const r = applyChange(a, { kind: 'review', mistakes: 0, at }).progress;
  const days = week(r, new Date(tomorrow));
  assert.equal(days.length, 7);
  assert.equal(days[5].date, date);
  assert.equal(days[5].lessons, 3);
  assert.equal(days[5].perfect, 2);
  assert.equal(days[5].stories, 1);
  assert.equal(days[5].earned, r.xp);
  assert.equal(days[6].lessons, 0);
});

test('профиль 1.1 получает заслуженные медали, прерванная серия их не отнимает', () => {
  const old = { ...start(), streak: 8, lastActiveOn: '2026-12-19',
    levels: { 'k1-2': { stars: 3, completedAt: now.toISOString() } } };
  assert.equal(has(old, 'first'), true);
  assert.equal(has(old, 'perfect'), true);
  const again = applyChange(old, level).progress;
  assert.equal(again.streak, 1);
  assert.equal(has(again, 'week'), true);
  assert.equal(activity(again, date).lessons, 1);
});

test('перенос гостя объединяет коллекцию и задания, повторный перенос не меняет баланс', () => {
  const one = applyChange({ ...start(), xp: 100 }, level).progress;
  const a = applyChange(one, sunset).progress;
  const b = applyChange(applyChange(one, claim).progress, { ...sunset, id: 'moon' }).progress;
  const combined = mergeProgress(a, b);
  assert.deepEqual(combined.journey?.owned, ['sunset', 'moon']);
  assert.equal(equipped(combined, 'sky')?.id, 'sunset');
  assert.equal(activity(combined, date).lessons, 1);
  assert.equal(applyChange(combined, claim).progress, combined);
  assert.deepEqual(mergeProgress(combined, b), combined);
});

test('журнал ограничен 90 днями занятий, старые достижения остаются', () => {
  let p: Progress = start();
  for (let i = 0; i < 95; i++) p = applyChange(p, { ...level, at: new Date(2027, 0, i + 1, 12).getTime() }).progress;
  assert.equal(Object.keys(p.journey!.days!).length, 90);
  assert.equal(has(p, 'week'), true);
  assert.equal(has(p, 'first'), true);
});
