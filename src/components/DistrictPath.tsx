// Тропинка уровней одного района (или города, если район один): табличка, учитель и уровни.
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
  const openIdx = curIdx >= 0 ? curIdx : Math.max(0, st.indexOf('open'));
  const many = city.districts.length > 1;
  const name = many ? `${city.city} · ${d.title}` : city.locked ? `${city.city} · первые уровни открыты` : city.city;
  const prev = city.districts[index - 1];
  const sign: CitySign = d.done === d.levels.length
    ? { eyebrow: `${name} пройден`, title: `Барикалла, ${progress.name}!`, tone: 'ok' }
    : st.every((x) => x === 'lock')
      ? { eyebrow: name, title: prev ? `Откроется после района ${prev.title.split(' · ').pop()}` : 'Откроется после предыдущего города', tone: 'lock' }
      : { eyebrow: name, title: `Уровень ${openIdx + 1} из ${d.levels.length} · ${d.levels[openIdx].title}`, tone: 'blue' };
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
        if (state === 'lock') showToast(city.locked && !isDemoLevel(level.id) ? 'Этот город скоро откроется. Попробуй первые уровни' : 'Сначала пройди предыдущий уровень');
        else router.push({ pathname: '/lesson/[levelId]', params: { levelId: level.id } });
      }}
    />
  );
}
