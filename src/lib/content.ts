// Контент курса. Встроен в сборку, чтобы приложение работало без сети;
// если подключён Supabase, свежая версия подтягивается из базы.
import course from '../../content/course.json';
import dictionary from '../../content/dictionary.json';
import { VOICE_ENABLED } from './features';
import { supabase } from './supabase';
import type { Course, Level, Story, Word } from './types';

const CACHE_KEY = 'doppa.content.v1';

/** Без голоса уровень «Аудирование» состоит из текстовых заданий, поэтому и называем его иначе */
function textOnlyTitles(levels: Level[]): Level[] {
  if (VOICE_ENABLED) return levels;
  return levels.map((l) => (l.title === 'Аудирование' ? { ...l, title: 'Собери и переведи' } : l));
}

export const bundled: Course = {
  words: dictionary as Word[],
  sections: course.sections,
  levels: textOnlyTitles(course.levels as Level[]),
  letters: course.letters,
  stories: course.stories as Story[],
};

/**
 * Карта (разделы и уровни) всегда из сборки: новые города, районы и уровни предложений
 * появляются вместе с версией приложения. Из базы и кэша берём слова, алфавит и истории.
 */
function withBundledMap(c: Course): Course | null {
  if (!Array.isArray(c.words) || !Array.isArray(c.letters) || !c.letters.length ||
      !Array.isArray(c.stories) || !c.stories.length) return null;
  const available = new Set(c.words.map((word) => word.id));
  if (bundled.levels.some((l) => l.wordIds.some((id) => !available.has(id)))) return null;
  return { ...c, sections: bundled.sections, levels: bundled.levels };
}

export function readCachedContent(): Course | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? withBundledMap(JSON.parse(raw) as Course) : null;
  } catch {
    return null;
  }
}

/** Загружает контент из Supabase. Возвращает null, если сервер не подключён или недоступен. */
export async function fetchRemoteContent(): Promise<Course | null> {
  if (!supabase) return null;
  const [w, a, st] = await Promise.all([
    supabase.from('words').select('*').order('id'),
    supabase.from('letters').select('*').order('position'),
    supabase.from('stories').select('*').order('position'),
  ]);
  if (w.error || a.error || st.error || !w.data?.length || !a.data?.length || !st.data?.length) return null;
  const next: Course = {
    words: w.data.map((r) => ({
      id: r.id, topic: r.topic, ug: r.ug, arabic: r.arabic, latin: r.latin, ru: r.ru,
      ruShort: r.ru_short, pos: r.pos, status: r.review_status, audio: r.audio_file,
    })),
    sections: bundled.sections,
    levels: bundled.levels,
    letters: a.data.map((r) => ({
      upper: r.upper, arabic: r.arabic, exampleWordId: r.example_word_id, uyghur: r.is_uyghur,
    })),
    stories: st.data.map((r) => ({
      id: r.id, position: r.position, title: r.title, audience: r.audience, minutes: r.minutes,
      art: r.art, wordId: r.word_id, paragraphs: r.paragraphs, quiz: r.quiz,
    })),
  };
  const checked = withBundledMap(next);
  if (!checked) return null;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ words: next.words, letters: next.letters, stories: next.stories }));
  } catch {}
  return checked;
}

export function wordMap(c: Course): Map<number, Word> {
  return new Map(c.words.map((w) => [w.id, w]));
}

export function levelWords(level: Level, words: Map<number, Word>): Word[] {
  return level.wordIds.map((id) => words.get(id)).filter((w): w is Word => !!w);
}
