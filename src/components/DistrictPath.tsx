// Тропинка уровней одного района с табличкой и учителем.
import { router } from 'expo-router';

import { sceneFor } from '@/components/cityArt';
import { MapScene, type CitySign, type Teacher } from '@/components/MapScene';
import { isDemoLevel, type City, type District } from '@/lib/map';
import { useStore } from '@/lib/store';
import type { Level, Word } from '@/lib/types';

/** Фраза учителя у текущего уровня: первое слово или предложение из его темы */
function teacherLine(level: Level, words: Map<number, Word>): Omit<Teacher, 'index'> {
  const phrase = level.items?.[0];
  if (phrase) return { ug: phrase.ug, ru: phrase.ru };
  const word = level.wordIds.map((id) => words.get(id)).find(Boolean);
  if (!word) return { ug: 'Салам!' };
  return { ug: word.ug.charAt(0).toUpperCase() + word.ug.slice(1), ru: word.ruShort };
}

export function DistrictPath({ city, district: d, index, last }: { city: City; district: District; index: number; last: boolean }) {
  const { words, progress, showToast } = useStore();
  if (!progress) return null;
  const st = d.states;
  const curIdx = st.indexOf('cur');
  const openIdx = curIdx >= 0 ? curIdx : st.indexOf('open');
  const name = `${city.city} · район ${index + 1} из ${city.districts.length}`;
  let sign: CitySign;
  if (d.done === d.levels.length) {
    sign = { eyebrow: `${city.city} · район ${index + 1} пройден`, title: `Барикалла, ${progress.name}!`, tone: 'ok' };
  } else if (openIdx < 0) {
    sign = { eyebrow: name, title: 'Пробные уроки пройдены', tone: 'ok' };
  } else {
    sign = { eyebrow: name, title: `${openIdx + 1} / ${d.levels.length}    ${d.levels[openIdx].title}`, tone: 'blue' };
  }
  // Учитель стоит у текущего уровня, а когда пройдено всё — у последнего
  const teacher: Teacher | undefined = curIdx >= 0
    ? { index: curIdx, ...teacherLine(d.levels[curIdx], words) }
    : last && d.done === d.levels.length
      ? { index: d.levels.length - 1, ug: 'Барикалла!', ru: 'молодец!' }
      : undefined;
  return (
    <MapScene
      levels={d.levels}
      states={st}
      who={progress.avatar}
      scene={sceneFor(city.city)}
      sign={sign}
      teacher={teacher}
      onOpen={(level, state) => {
        if (state === 'lock') showToast(city.locked && !isDemoLevel(level.id) ? 'Сначала пройди предыдущий город' : 'Сначала пройди предыдущий уровень');
        else router.push({ pathname: '/lesson/[levelId]', params: { levelId: level.id } });
      }}
    />
  );
}
