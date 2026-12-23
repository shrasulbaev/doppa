/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import course from '../../content/course.json' with { type: 'json' };
import { courseMap } from './map.ts';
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
