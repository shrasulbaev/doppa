// Уровни предложений: сборка предложения из слов, пропуск, перевод на русский и аудирование.
// Без React и сети, чтобы легко тестировать.
import { buildSteps, levelPhrases, prepare, shuffle, type Rng, type Step } from './lesson.ts';
import { VOICE_ENABLED } from './features.ts';
import type { Level, SentenceTask, Word } from './types';

export const SENTENCE_TASKS: SentenceTask[] = ['build', 'gap', 'translate', 'listen'];

/** Виды заданий уровня. Без голоса аудирование убираем; если не осталось ничего, собираем и переводим. */
export function levelTasks(level: Level, voice: boolean = VOICE_ENABLED): SentenceTask[] {
  const all = level.tasks?.length ? level.tasks : SENTENCE_TASKS;
  if (voice) return all;
  const text = all.filter((k) => k !== 'listen');
  return text.length ? text : ['build', 'translate'];
}

/** Слова предложения без знаков препинания и заглавных букв: так их сравниваем и раскладываем по плиткам */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?;:«»"()]/g, ' ')
    .replace(/\s[—–-]\s/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Плитки: слова ответа и лишние слова вперемешку. Повторяющиеся лишние слова убираем. */
function tilesFor(answer: string[], extra: string[], rng: Rng) {
  const spare = Array.from(new Set(extra.map((w) => w.toLowerCase()))).filter((w) => !answer.includes(w));
  return shuffle([...answer, ...spare], rng).map((char, id) => ({ id, char }));
}

/** Лишние русские слова: из перевода других предложений уровня, если своих не задано */
function ruDistractors(word: Word, pool: Word[], rng: Rng): string[] {
  if (word.wrongRu?.length) return word.wrongRu;
  const own = tokens(word.ru);
  const others = shuffle(pool.filter((w) => w.ug !== word.ug).flatMap((w) => tokens(w.ru)), rng);
  return Array.from(new Set(others.filter((w) => !own.includes(w)))).slice(0, 3);
}

/** Какое слово пропускаем: заданное в контенте или последнее (обычно глагол) */
export function gapWord(word: Word): string {
  const parts = tokens(word.ug);
  const wanted = word.gap?.toLowerCase();
  return wanted && parts.includes(wanted) ? wanted : parts[parts.length - 1];
}

/** Готовит случайную часть заданий предложений; остальные задания готовит prepare из lesson.ts */
export function prepareSentence(step: Step, pool: Word[], rng: Rng = Math.random): Step {
  switch (step.kind) {
    case 'gap': {
      const answer = gapWord(step.word);
      const words = step.word.ug.split(/\s+/);
      // Ищем пропуск в исходной записи, чтобы сохранить заглавную букву и знаки препинания
      const at = words.findIndex((w) => tokens(w)[0] === answer);
      const raw = words[at] ?? '';
      const tail = raw.slice(raw.toLowerCase().indexOf(answer) + answer.length);
      const before = words.slice(0, at).join(' ');
      const after = [tail, ...words.slice(at + 1)].join(' ').trim();
      const others = Array.from(new Set((step.word.wrong ?? []).map((w) => w.toLowerCase()))).filter((w) => w !== answer);
      return { ...step, answer, before, after, options: shuffle([answer, ...others.slice(0, 3)], rng) };
    }
    case 'translate':
      return { ...step, tiles: tilesFor(tokens(step.word.ru), ruDistractors(step.word, pool, rng), rng) };
    case 'listen':
      return { ...step, tiles: tilesFor(tokens(step.word.ug), step.word.wrong ?? [], rng) };
    default:
      return prepare(step, pool, rng);
  }
}

export function checkGap(step: Extract<Step, { kind: 'gap' }>, picked: string): boolean {
  return picked === step.answer;
}

/** Собранный ответ сравниваем по словам, без знаков препинания и регистра */
export function checkTiles(step: Extract<Step, { kind: 'translate' | 'listen' }>, built: string[]): boolean {
  const want = tokens(step.kind === 'translate' ? step.word.ru : step.word.ug);
  return built.join(' ') === want.join(' ');
}

/** Задание по виду: сборка по-уйгурски, пропуск, перевод или аудирование */
function task(kind: SentenceTask, word: Word): Step {
  switch (kind) {
    case 'build': return { kind: 'build', word, tiles: [] };
    case 'gap': return { kind: 'gap', word, before: '', after: '', answer: '', options: [] };
    case 'translate': return { kind: 'translate', word, tiles: [] };
    case 'listen': return { kind: 'listen', word, tiles: [] };
  }
}

/** В пропуске нужны хотя бы два варианта ответа */
function canGap(word: Word): boolean {
  const answer = gapWord(word);
  return (word.wrong ?? []).some((w) => w.toLowerCase() !== answer);
}

/**
 * Урок предложений. Обычный уровень: правило, потом каждое предложение знакомится
 * и закрепляется двумя разными заданиями; виды заданий идут по кругу.
 * Повторение и испытание: без знакомства, по два задания на предложение вперемешку.
 */
export function buildSentenceLesson(level: Level, rng: Rng = Math.random, voice: boolean = VOICE_ENABLED): Step[] {
  const all = levelPhrases(level);
  const items = level.count && level.count < all.length ? shuffle(all, rng).slice(0, level.count) : all;
  const kinds = levelTasks(level, voice);
  const pick = (word: Word, k: number): Step => {
    const kind = kinds[k % kinds.length];
    // Если пропуск сделать не из чего, собираем предложение
    return task(kind === 'gap' && !canGap(word) ? 'build' : kind, word);
  };
  const plan: Step[] = level.rule && !level.review ? [{ kind: 'rule', rule: level.rule }] : [];
  items.forEach((word, i) => {
    if (!level.review) plan.push({ kind: 'intro', word });
    const first = pick(word, i);
    plan.push(first);
    // Второе задание другого вида, если видов больше одного
    if (kinds.length > 1) {
      let k = i + 1;
      while (kinds[k % kinds.length] === kinds[i % kinds.length]) k++;
      plan.push(pick(word, k));
    }
    if (!level.review && i % 4 === 3) {
      const four = items.slice(i - 3, i + 1);
      if (new Set(four.map((w) => w.ruShort)).size === four.length) plan.push({ kind: 'match', words: four, left: [], right: [] });
    }
  });
  const steps = level.review ? shuffleReview(plan, rng) : plan;
  return steps.map((s) => prepareSentence(s, all, rng));
}

/** В испытании задания перемешаны, но два задания про одно предложение не идут подряд */
function shuffleReview(plan: Step[], rng: Rng): Step[] {
  const out = shuffle(plan, rng);
  for (let i = 1; i < out.length; i++) {
    const same = (a: Step, b: Step) => 'word' in a && 'word' in b && a.word.ug === b.word.ug;
    if (!same(out[i - 1], out[i])) continue;
    const j = out.findIndex((s, k) => k > i && !same(out[i - 1], s));
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Повторение слов: без знакомства, выбор в обе стороны, сборка и пары */
export function buildWordReview(words: Word[], pool: Word[], count: number | undefined, rng: Rng = Math.random): Step[] {
  const items = count && count < words.length ? shuffle(words, rng).slice(0, count) : shuffle(words, rng);
  return buildSteps(items, pool, { choose: ['ug-ru', 'ru-ug'], build: true, match: true }, rng);
}
