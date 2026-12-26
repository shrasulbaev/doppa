/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import course from '../../content/course.json' with { type: 'json' };
import dictionary from '../../content/dictionary.json' with { type: 'json' };
import { buildSentenceLesson, buildWordReview, checkGap, checkTiles, gapWord, levelTasks, prepareSentence, tokens } from './sentences.ts';
import { checkBuild, levelPhrases, type Step } from './lesson.ts';
import type { Level, Word } from './types.ts';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const levels = course.levels as Level[];
const sentenceLevels = levels.filter((l) => l.kind === 'sentences');

const level: Level = {
  id: 't', sectionId: 's', position: 1, title: 'Тест', wordIds: [], kind: 'sentences',
  rule: { text: 'Правило', examples: [{ ug: 'Мән чай ичимән', ru: 'Я пью чай' }] },
  items: [
    { ug: 'Мән чай ичимән', ru: 'Я пью чай', gap: 'ичимән', wrong: ['ичиду', 'ичисән'] },
    { ug: 'Сән су ичисән', ru: 'Ты пьёшь воду', gap: 'ичисән', wrong: ['ичимән', 'ичиду'] },
    { ug: 'Бу ким?', ru: 'Кто это?', gap: 'ким', wrong: ['немә'] },
    { ug: 'Атам өйдә', ru: 'Мой отец дома', wrong: ['өйгә'] },
  ],
};

test('слова предложения без знаков препинания и заглавных', () => {
  assert.deepEqual(tokens('Яхшимусиз! Исмиңиз немә?'), ['яхшимусиз', 'исмиңиз', 'немә']);
  assert.deepEqual(tokens('Урумчи — большой город'), ['урумчи', 'большой', 'город']);
});

test('урок предложений: правило, знакомство до заданий, два разных задания на предложение', () => {
  const steps = buildSentenceLesson(level, seeded(), true);
  assert.equal(steps[0].kind, 'rule');
  const seen = new Set<string>();
  const perWord = new Map<string, string[]>();
  for (const s of steps.slice(1)) {
    if (s.kind === 'intro') { seen.add(s.word.ug); continue; }
    if (s.kind === 'match') { s.words.forEach((w) => assert.ok(seen.has(w.ug))); continue; }
    assert.ok('word' in s);
    assert.ok(seen.has(s.word.ug), `${s.kind} до знакомства с «${s.word.ug}»`);
    perWord.set(s.word.ug, [...(perWord.get(s.word.ug) ?? []), s.kind]);
  }
  for (const [ug, kinds] of perWord) {
    assert.equal(kinds.length, 2, ug);
    assert.notEqual(kinds[0], kinds[1], ug);
  }
  // Все четыре вида заданий встречаются
  const kinds = new Set(steps.map((s) => s.kind));
  for (const k of ['build', 'gap', 'translate', 'listen']) assert.ok(kinds.has(k as Step['kind']), k);
});

test('пропуск: верный ответ среди вариантов, остальная часть предложения на месте', () => {
  const word = levelPhrases(level)[2];
  const s = prepareSentence({ kind: 'gap', word, before: '', after: '', answer: '', options: [] }, [], seeded());
  assert.ok(s.kind === 'gap');
  assert.equal(s.answer, 'ким');
  assert.equal(s.before, 'Бу');
  assert.equal(s.after, '?');
  assert.deepEqual([...s.options].sort(), ['ким', 'немә']);
  assert.ok(checkGap(s, 'ким'));
  assert.ok(!checkGap(s, 'немә'));
  // Без заданного слова пропускаем последнее
  assert.equal(gapWord(levelPhrases(level)[3]), 'өйдә');
});

test('перевод и аудирование собираются из плиток, лишние слова не мешают', () => {
  const words = levelPhrases(level);
  for (const kind of ['translate', 'listen'] as const) {
    const s = prepareSentence({ kind, word: words[0], tiles: [] }, words, seeded(3));
    assert.ok(s.kind === kind);
    const want = tokens(kind === 'translate' ? 'Я пью чай' : 'Мән чай ичимән');
    const chars = s.tiles.map((t) => t.char);
    want.forEach((w) => assert.ok(chars.includes(w), `${kind}: нет плитки ${w}`));
    assert.ok(chars.length > want.length, `${kind}: нет лишних слов`);
    assert.ok(checkTiles(s, want));
    assert.ok(!checkTiles(s, [...want].reverse()));
  }
});

test('испытание: без знакомства и правила, берёт count предложений', () => {
  const review = { ...level, review: true, count: 3 };
  const steps = buildSentenceLesson(review, seeded(5));
  assert.ok(steps.every((s) => s.kind !== 'intro' && s.kind !== 'rule'));
  const used = new Set(steps.map((s) => ('word' in s ? s.word.ug : '')));
  assert.equal(used.size, 3);
  // Задания про одно предложение не идут подряд, если есть из чего выбрать
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i];
    if ('word' in a && 'word' in b) assert.notEqual(a.word.ug, b.word.ug);
  }
});

test('задания одного вида: уровень «Аудирование»', () => {
  const steps = buildSentenceLesson({ ...level, review: true, tasks: ['listen'] }, seeded(), true);
  assert.equal(steps.length, 4);
  assert.ok(steps.every((s) => s.kind === 'listen'));
});

test('без голоса: аудирования нет, вместо него текстовые задания', () => {
  const steps = buildSentenceLesson(level, seeded(), false);
  assert.ok(steps.every((s) => s.kind !== 'listen'));
  assert.ok(steps.some((s) => s.kind === 'translate'));
  // Уровень «Аудирование» превращается в сборку и перевод
  const only = buildSentenceLesson({ ...level, review: true, tasks: ['listen'] }, seeded(), false);
  assert.ok(only.length > 0);
  assert.ok(only.every((s) => s.kind === 'build' || s.kind === 'translate'));
  assert.deepEqual(levelTasks({ ...level, tasks: ['listen'] }, false), ['build', 'translate']);
  assert.deepEqual(levelTasks({ ...level, tasks: undefined }, false), ['build', 'gap', 'translate']);
});

test('повторение слов: без знакомства, слова из списка', () => {
  const words = (dictionary as Word[]).slice(0, 12);
  const steps = buildWordReview(words, dictionary as Word[], 8, seeded());
  assert.ok(steps.every((s) => s.kind !== 'intro'));
  const used = new Set(steps.flatMap((s) => (s.kind === 'match' ? s.words : 'word' in s ? [s.word] : [])).map((w) => w.id));
  assert.equal(used.size, 8);
});

// ---------- Проверка контента курса ----------

test('Кашгар: 7 районов по 10 уровней, в остальных городах по 2 новых уровня в начале', () => {
  const kashgar = course.sections.filter((s) => s.city === 'Кашгар');
  assert.equal(kashgar.length, 7);
  for (const s of kashgar) assert.equal(levels.filter((l) => l.sectionId === s.id).length, 10, s.title);
  for (const city of new Set(course.sections.map(s => s.city))) {
    if (city === 'Кашгар') continue;
    const districts = course.sections.filter(s => s.city === city);
    assert.equal(districts.length, 4);
    const own = districts.flatMap(d => levels.filter(l => l.sectionId === d.id).sort((a, b) => a.position - b.position));
    const prefix = districts[0].id;
    assert.deepEqual(own.slice(0, 2).map(l => l.id), [`${prefix}-s1`, `${prefix}-s2`], city);
    assert.ok(own.slice(0, 2).every(l => l.kind === 'sentences'));
    assert.equal(own.length, city === 'Урумчи' ? 11 : 12, city);
  }
});

test('уровни: уникальные id и позиции, слова есть в словаре', () => {
  assert.equal(new Set(levels.map((l) => l.id)).size, levels.length);
  const ids = new Set((dictionary as Word[]).map((w) => w.id));
  for (const s of course.sections) {
    const pos = levels.filter((l) => l.sectionId === s.id).map((l) => l.position);
    assert.equal(new Set(pos).size, pos.length, s.title);
  }
  for (const l of levels) l.wordIds.forEach((id) => assert.ok(ids.has(id), `${l.id}: нет слова ${id}`));
});

test('каждое предложение можно собрать, перевести и заполнить пропуск', () => {
  for (const l of sentenceLevels) {
    assert.ok(l.items?.length, l.id);
    for (const it of l.items ?? []) {
      const where = `${l.id} «${it.ug}»`;
      const parts = tokens(it.ug);
      assert.ok(parts.length >= 2, `${where}: в предложении меньше двух слов`);
      assert.ok(tokens(it.ru).length >= 1, where);
      assert.ok(it.gap && parts.includes(it.gap.toLowerCase()), `${where}: пропуск «${it.gap}» не найден`);
      const wrong = (it.wrong ?? []).map((w) => w.toLowerCase());
      assert.ok(wrong.length >= 1, `${where}: нет вариантов для пропуска`);
      assert.ok(!wrong.includes(it.gap!.toLowerCase()), `${where}: верный ответ среди лишних`);
    }
    // Каждое задание уровня реально собирается и проверяется верным ответом
    for (let seed = 1; seed <= 3; seed++) {
      for (const s of buildSentenceLesson(l, seeded(seed))) {
        if (s.kind === 'gap') assert.ok(checkGap(s, s.answer) && s.options.length >= 2, `${l.id}: пропуск`);
        if (s.kind === 'translate') assert.ok(checkTiles(s, tokens(s.word.ru)), `${l.id}: перевод`);
        if (s.kind === 'listen') assert.ok(checkTiles(s, tokens(s.word.ug)), `${l.id}: аудирование`);
        if (s.kind === 'build') {
          const answer = s.word.ug.toLowerCase().split(/\s+/);
          assert.ok(checkBuild(s, answer), `${l.id}: сборка «${s.word.ug}»`);
          answer.forEach((w) => assert.ok(s.tiles.some((t) => t.char === w), `${l.id}: нет плитки ${w}`));
        }
      }
    }
  }
});

test('в одном уровне нет двух одинаковых переводов (иначе поиск пар двусмысленный)', () => {
  for (const l of sentenceLevels.filter((x) => !x.review)) {
    const ru = (l.items ?? []).map((i) => i.ru);
    assert.equal(new Set(ru).size, ru.length, l.id);
  }
});
