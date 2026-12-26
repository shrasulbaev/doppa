/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import course from '../../content/course.json' with { type: 'json' };
import { canOpenCourseLevel, courseMap } from './map.ts';
import type { Course } from './types.ts';

const content = course as unknown as Course;

test('карта: 6 городов, у Кашгара 7 районов, новичок в первом уровне, остальные города «скоро» с демо', () => {
  const { cities, current } = courseMap(content, {});
  assert.equal(cities.length, 6);
  assert.equal(cities[0].districts.length, 7);
  assert.equal(cities[0].total, 70);
  assert.deepEqual(current, { city: 0, district: 0, level: 0 });
  assert.ok(!cities[0].locked);
  for (const c of cities.slice(1)) {
    assert.ok(c.locked, c.city);
    assert.equal(c.demo.length, 2, c.city);
    // Демо-уровни открыты, остальные закрыты
    const st = c.districts[0].states;
    assert.deepEqual(st.slice(0, 2), ['open', 'open'], c.city);
    assert.ok(st.slice(2).every((x) => x === 'lock'), c.city);
  }
});

test('карта: тестовая учётка открывает все города', () => {
  const { cities } = courseMap(content, {}, true);
  assert.ok(cities.every((c) => !c.locked));
  assert.ok(cities.every((c) => c.districts.every((d) => d.states.every((x) => x !== 'lock'))));
});

test('карта: прогресс считается по районам, текущий район второй', () => {
  const first = content.levels.filter((l) => l.sectionId === 'kashgar-1').map((l) => l.id);
  const done = Object.fromEntries(first.map((id) => [id, { stars: 3 }]));
  const { cities, current } = courseMap(content, done);
  assert.equal(cities[0].districts[0].done, 10);
  assert.equal(cities[0].done, 10);
  assert.deepEqual(current, { city: 0, district: 1, level: 0 });
});

test('пробные уроки не передвигают маршрут даже при прохождении обоих в последнем городе', () => {
  for (const done of [{ 'urumqi-s1': 1 }, { 'urumqi-s1': 1, 'urumqi-s2': 1 }, { 'urumqi-1': 1 }]) {
    const map = courseMap(content, done);
    assert.deepEqual(map.current, { city: 0, district: 0, level: 0 });
    assert.ok(map.cities.slice(1).every((c) => c.locked));
    assert.equal(map.cities[0].districts[0].states[1], 'lock');
    assert.equal(map.cities[5].districts[0].states[3], 'lock');
    assert.equal(canOpenCourseLevel(map, 'k1-2'), false);
    assert.equal(canOpenCourseLevel(map, 'urumqi-s2'), true);
    assert.equal(canOpenCourseLevel(map, 'unknown'), false);
  }
});

test('после Кашгара Турфан сразу доступен, учитываются заранее решённые задания', () => {
  const first = courseMap(content, {}).cities[0].districts.flatMap((d) => d.levels);
  const done = Object.fromEntries(first.map((l) => [l.id, 1]));
  for (const [n, extra] of [{}, { 'turpan-s1': 1 }, { 'turpan-s1': 1, 'turpan-s2': 1 }].entries()) {
    const map = courseMap(content, { ...done, ...extra });
    assert.equal(map.cities[1].locked, false);
    assert.ok(canOpenCourseLevel(map, 'turpan-s2'));
    assert.deepEqual(map.current, { city: 1, district: 0, level: n });
  }
  assert.equal(courseMap(content, { ...done, 'turpan-s2': 1 }).current?.level, 0);
});

test('весь маршрут проходим по порядку без пропусков, затем доступен повтор', () => {
  const done: Record<string, number> = {};
  const all = courseMap(content, {}).cities.flatMap((c) => c.districts.flatMap((d) => d.levels));
  for (const l of all) {
    const map = courseMap(content, done);
    const here = map.current!;
    assert.equal(map.cities[here.city].districts[here.district].levels[here.level].id, l.id);
    assert.ok(!map.cities[here.city].locked);
    assert.equal(map.cities.flatMap((c) => c.districts.flatMap((d) => d.states)).filter((s) => s === 'cur').length, 1);
    done[l.id] = 1;
  }
  assert.equal(courseMap(content, done).current, null);
  assert.ok(all.every((l) => canOpenCourseLevel(courseMap(content, done), l.id)));
});

test('все уровни карты можно сохранить после загрузки каталога без очистки таблиц', () => {
  const sql = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(sql, /^\s*truncate\b/im);
  const rows = sql.split('insert into levels ')[1].split('on conflict')[0];
  const ids = [...rows.matchAll(/^\s*\('([^']+)',/gm)].map((match) => match[1]);
  assert.deepEqual(ids.sort(), content.levels.map((level) => level.id).sort());
});
