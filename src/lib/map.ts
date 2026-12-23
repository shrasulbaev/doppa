// Карта курса по макету: города → районы → уровни. Без React, чтобы легко тестировать.
import { levelStates, type LevelState } from './rules.ts';
import type { Course, Level, Section } from './types';

/** Подписи городов на главной: чему учит город */
export const CITY_INFO: Record<string, { theme: string; lead: string; tagline: string }> = {
  Кашгар: { theme: 'Слова', lead: 'Базовые слова', tagline: 'Самые нужные слова и первые предложения' },
  Турфан: { theme: 'Словосочетания', lead: 'Словосочетания', tagline: '«красное яблоко», «дом отца»' },
  Хотан: { theme: 'Бытовые предложения', lead: 'Бытовые предложения', tagline: '«Я иду на базар», «Мой день»' },
  Кульджа: { theme: 'Диалоги', lead: 'Диалоги', tagline: 'Знакомство, в гостях' },
  Аксу: { theme: 'Сложные предложения', lead: 'Сложные предложения', tagline: '«потому что…», «если…»' },
  Урумчи: { theme: 'Тексты и речь', lead: 'Тексты и речь', tagline: 'Короткие тексты и письма' },
};

/** Демо-уровни предложений в начале городов открыты всегда, чтобы их можно было показать */
export function isDemoLevel(id: string): boolean {
  return /-s\d+$/.test(id);
}

export type District = Section & { levels: Level[]; states: LevelState[]; done: number };
export type City = {
  city: string;
  index: number;
  districts: District[];
  done: number;
  total: number;
  /** Ни один обычный уровень города ещё не открыт */
  locked: boolean;
  demo: Level[];
};

export type CourseMap = { cities: City[]; current: { city: number; district: number; level: number } | null };

export function courseMap(content: Course, done: Record<string, unknown>, unlockAll = false): CourseMap {
  const sections = content.sections
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((sec) => ({ ...sec, levels: content.levels.filter((l) => l.sectionId === sec.id).sort((a, b) => a.position - b.position) }))
    .filter((s) => s.levels.length);
  const all = sections.flatMap((s) => s.levels);
  const { cur, states } = levelStates(all.map((l) => l.id), done, unlockAll);
  const stateOf = new Map(all.map((l, i) => [l.id, states[i]]));
  const opened = (l: Level): LevelState => {
    const st = stateOf.get(l.id) ?? 'lock';
    return st === 'lock' && isDemoLevel(l.id) ? 'open' : st;
  };

  const cities: City[] = [];
  for (const sec of sections) {
    let city = cities.find((c) => c.city === sec.city);
    if (!city) {
      city = { city: sec.city, index: cities.length, districts: [], done: 0, total: 0, locked: true, demo: [] };
      cities.push(city);
    }
    const st = sec.levels.map(opened);
    const d: District = { ...sec, states: st, done: st.filter((x) => x === 'done').length };
    city.districts.push(d);
    city.done += d.done;
    city.total += sec.levels.length;
    city.demo.push(...sec.levels.filter((l) => isDemoLevel(l.id)));
    if (sec.levels.some((l) => !isDemoLevel(l.id) && (stateOf.get(l.id) ?? 'lock') !== 'lock')) city.locked = false;
  }

  let current: CourseMap['current'] = null;
  const curLevel = all[cur];
  if (curLevel) {
    cities.forEach((c, ci) => c.districts.forEach((d, di) => {
      const li = d.levels.findIndex((l) => l.id === curLevel.id);
      if (li >= 0) current = { city: ci, district: di, level: li };
    }));
  }
  return { cities, current };
}
