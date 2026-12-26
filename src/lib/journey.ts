import { currentStreak, dayKey } from './rules.ts';
import type { Activity, Journey, Progress } from './types';

export type Slot = 'sky' | 'frame';
export type Product = { id: string; slot: Slot; title: string; price: number; color: string };

export const products: Product[] = [
  { id: 'sunset', slot: 'sky', title: 'Закат в Кашгаре', price: 40, color: '#ED795C' },
  { id: 'moon', slot: 'sky', title: 'Лунная ночь', price: 80, color: '#202B62' },
  { id: 'jade', slot: 'frame', title: 'Нефрит', price: 30, color: '#139784' },
  { id: 'ruby', slot: 'frame', title: 'Рубин', price: 50, color: '#CA3856' },
  { id: 'gold', slot: 'frame', title: 'Золото', price: 75, color: '#EFA323' },
];

export function equipped(p: Progress, slot: Slot) {
  const id = p.journey?.[slot];
  return products.find(item => item.slot === slot && item.id === id && p.journey?.owned?.includes(id));
}

const missions = [
  { id: 'lessons', title: 'Войти в ритм', text: 'Заверши два урока. Повторы тоже считаются.', goal: 2, bonus: 10 },
  { id: 'perfect', title: 'Без ошибок', text: 'Пройди один урок без ошибок.', goal: 1, bonus: 5 },
  { id: 'writing', title: 'Мастер пера', text: 'Заверши урок в разделе «Письмо».', goal: 1, bonus: 5 },
] as const;

export function activity(p: Progress, date: string): Activity {
  return {
    lessons: 0, writing: 0, perfect: 0, stories: 0, spent: 0, claimed: [],
    earned: p.day?.date === date ? p.day.earned : 0,
    ...p.journey?.days?.[date],
  };
}

export function dailyMissions(p: Progress, date: string) {
  const day = activity(p, date);
  return missions.map(m => {
    const count = Math.min(day[m.id], m.goal);
    const claimed = day.claimed.includes(m.id);
    return { ...m, count, claimed, ready: !claimed && count >= m.goal };
  });
}

export function week(p: Progress, now: Date) {
  // Календарные дни вместо интервалов по 24 часа при переводе часов.
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - 6, 12);
    const date = dayKey(day);
    return { day, date, ...activity(p, date) };
  });
}

export function achievements(p: Progress, now?: Date) {
  const ids = Object.keys(p.levels);
  const writing = ids.filter(id => id.startsWith('w-')).length;
  const stars = Object.values(p.levels).filter(l => l.stars === 3).length;
  const sets = Object.values(p.journey?.days ?? {}).filter(d => missions.every(m => d.claimed?.includes(m.id))).length;
  const medal = (id: string, title: string, text: string, value: number, goal = 1) => {
    const unlocked = value >= goal || !!p.journey?.medals?.includes(id);
    return { id, title, text, goal, count: unlocked ? goal : value, unlocked };
  };
  return [
    medal('first', 'Первый шаг', 'Заверши первый урок', ids.length),
    medal('perfect', 'Три звезды', 'Получи три звезды за урок', stars),
    medal('pen', 'Каллиграф', 'Пройди урок письма', writing),
    medal('story', 'Рассказчик', 'Прочти историю до конца', Object.keys(p.stories).length),
    medal('daily', 'Всё по плану', 'Забери все три награды за день', sets),
    medal('bazaar', 'Знаток базара', 'Купи панораму или рамку', p.journey?.owned?.length ?? 0),
    medal('ten', 'Путешественник', 'Пройди 10 уровней на карте', ids.length - writing, 10),
    medal('week', 'Семь пиал', 'Занимайся 7 дней подряд', now && p.streak < 7 ? currentStreak(p, now) : p.streak, 7),
    medal('master', 'Звёздный путь', 'Получи три звезды в 25 уроках', stars, 25),
  ];
}

function union(a: string[] = [], b: string[] = []) {
  return [...new Set([...a, ...b])];
}

const medals = (p: Progress) => union(p.journey?.medals, achievements(p).filter(m => m.unlocked).map(m => m.id));

// Сохраняем полученные значки, даже если серия прервётся или день уйдёт из журнала.
export function award(before: Progress | null, after: Progress): Progress {
  const all = union(before ? medals(before) : [], medals(after));
  if (all.length === (after.journey?.medals?.length ?? 0)) return after;
  return { ...after, journey: { ...after.journey, medals: all } };
}

function recent(days: Record<string, Activity>) {
  const dates = Object.keys(days);
  if (dates.length <= 90) return days;
  return Object.fromEntries(dates.sort().slice(-90).map(date => [date, days[date]]));
}

export function record(p: Progress, date: string, day: Activity): Progress {
  const days = recent({ ...p.journey?.days, [date]: day });
  return { ...p, journey: { ...p.journey, days } };
}

export function mergeJourney(account: Progress, guest: Progress): Journey {
  const a = account.journey, b = guest.journey;
  const days = { ...a?.days };
  for (const date of Object.keys(b?.days ?? {})) {
    const x = activity(account, date), y = activity(guest, date);
    days[date] = {
      lessons: Math.max(x.lessons, y.lessons), writing: Math.max(x.writing, y.writing),
      perfect: Math.max(x.perfect, y.perfect), stories: Math.max(x.stories, y.stories),
      earned: Math.max(x.earned, y.earned), spent: Math.max(x.spent, y.spent),
      claimed: union(x.claimed, y.claimed),
    };
  }
  return {
    ...b, ...a, days: recent(days), owned: union(a?.owned, b?.owned),
    medals: union(medals(account), medals(guest)),
  };
}

export function claim(p: Progress, date: string, id: string): Progress {
  const mission = dailyMissions(p, date).find(m => m.id === id && m.ready);
  if (!mission) return p;
  const day = activity(p, date);
  day.claimed = [...day.claimed, id];
  day.earned += mission.bonus;
  // Бонус за задание не продвигает цель дня, её выполняют занятиями.
  return record({ ...p, xp: p.xp + mission.bonus }, date, day);
}

export function purchase(p: Progress, id: string): Progress {
  const item = products.find(product => product.id === id);
  const owned = p.journey?.owned ?? [];
  if (!item || owned.includes(id) || p.xp < item.price) return p;
  return {
    ...p, xp: p.xp - item.price,
    journey: { ...p.journey, owned: [...owned, id], [item.slot]: id },
  };
}

export function equip(p: Progress, slot: Slot, id: string): Progress {
  if (id && (!p.journey?.owned?.includes(id) || !products.some(v => v.id === id && v.slot === slot))) return p;
  if ((p.journey?.[slot] ?? '') === id) return p;
  return { ...p, journey: { ...p.journey, [slot]: id } };
}
