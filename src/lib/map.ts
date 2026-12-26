// Карта курса по макету: города → районы → уровни. Без React, чтобы легко тестировать.
import { levelStates, type LevelState } from './rules.ts';
import type { Course, Level, Section } from './types';

/** Подписи городов на главной: чему учит город */
export const CITY_INFO: Record<string, { theme: string; lead: string; tagline: string }> = {
  Кашгар: { theme: 'Слова', lead: 'Базовые слова', tagline: 'Самые нужные слова и первые предложения' },
  Турфан: { theme: 'Словосочетания', lead: 'Словосочетания', tagline: 'Описывай предметы и говори, кому они принадлежат.' },
  Хотан: { theme: 'Бытовые предложения', lead: 'Бытовые предложения', tagline: 'Расскажи о покупках, семье и своём дне.' },
  Кульджа: { theme: 'Диалоги', lead: 'Диалоги', tagline: 'Познакомься с соседями и поддержи разговор в гостях.' },
  Аксу: { theme: 'Сложные предложения', lead: 'Сложные предложения', tagline: 'Объясняй причины и строй планы со словом «если».' },
  Урумчи: { theme: 'Тексты и речь', lead: 'Тексты и речь', tagline: 'Опиши свой город и напиши письмо другу.' },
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
  /** До города ещё не дошли по основному маршруту */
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
  const cities: City[] = [];
  for (const sec of sections) {
    let city = cities.find((c) => c.city === sec.city);
    if (!city) {
      city = { city: sec.city, index: cities.length, districts: [], done: 0, total: 0, locked: false, demo: [] };
      cities.push(city);
    }
    city.districts.push({ ...sec, states: [], done: 0 });
    city.total += sec.levels.length;
    city.demo.push(...sec.levels.filter((l) => isDemoLevel(l.id)));
  }

  // Только основной маршрут определяет город. Пробный урок можно пройти заранее,
  // но это не открывает город и не снимает замки на предыдущих разделах.
  let current: CourseMap['current'] = null;
  for (const city of cities) {
    const reached = current === null;
    city.locked = !reached && !unlockAll;
    const ids = city.districts.flatMap((d) => d.levels.map((l) => l.id));
    const { states } = levelStates(ids, done, unlockAll, isDemoLevel);
    let i = 0;
    for (const [di, d] of city.districts.entries()) {
      d.states = d.levels.map((l, li) => {
        const state = states[i++];
        if (state === 'done') return 'done';
        if (!reached) return isDemoLevel(l.id) || unlockAll ? 'open' : 'lock';
        if (state === 'cur') current = { city: city.index, district: di, level: li };
        return state;
      });
      d.done = d.states.filter((x) => x === 'done').length;
      city.done += d.done;
    }
  }
  return { cities, current };
}

/** Проверка самого маршрута урока, включая открытие по прямой ссылке. */
export function canOpenCourseLevel(map: CourseMap, id: string): boolean {
  return map.cities.some((c) => c.districts.some((d) =>
    d.levels.some((l, i) => l.id === id && d.states[i] !== 'lock')));
}
