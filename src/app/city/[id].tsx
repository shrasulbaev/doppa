// Экран города по макету. У Кашгара карточки районов, у остальных городов сразу тропинка уровней.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Bar, DistrictIcon, Hero, ScreenHeader, TrophyIcon } from '@/components/CourseUI';
import { DistrictPath } from '@/components/DistrictPath';
import { CheckIcon, LockIcon } from '@/components/icons';
import { CITY_INFO, courseMap, type City, type District } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

export default function CityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content, progress } = useStore();
  if (!progress) return null;
  const { cities, current } = courseMap(content, progress.levels, progress.unlockAll);
  const city = cities[Number(id)];
  if (!city) return <Redirect href="/" />;
  const info = CITY_INFO[city.city];
  const here = current?.city === city.index ? current.district : -1;

  return (
    <View style={{ flex: 1, backgroundColor: colors.meadow }}>
      <ScreenHeader title={city.city} />
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ padding: 16, paddingBottom: city.districts.length > 1 ? 4 : 12 }}>
          <Hero
            eyebrow={`Город ${city.index + 1} из ${cities.length}${info ? ` · ${info.theme}` : ''}`}
            title={city.city}
            sub={city.locked ? 'Город скоро откроется. Первые уровни уже доступны' : info?.tagline}
            right={<Ring done={city.done} total={city.total} />}>
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              <Bar value={city.done / Math.max(1, city.total)} color="#fff" track="rgba(255,255,255,0.3)" />
            </View>
          </Hero>
        </View>
        {city.districts.length > 1 ? (
          <View style={s.grid}>
            {city.districts.map((d, i) => (
              <DistrictCard key={d.id} city={city} d={d} i={i} here={i === here} last={i === city.districts.length - 1} />
            ))}
          </View>
        ) : (
          city.districts[0] && <DistrictPath city={city} district={city.districts[0]} index={0} last={city.index === cities.length - 1} />
        )}
      </ScrollView>
    </View>
  );
}

function Ring({ done, total }: { done: number; total: number }) {
  return (
    <View style={s.ring}>
      <Text style={s.ringNum}>{done}</Text>
      <Text style={s.ringOf}>из {total}</Text>
    </View>
  );
}

function DistrictCard({ city, d, i, here, last }: { city: City; d: District; i: number; here: boolean; last: boolean }) {
  const { showToast } = useStore();
  const all = d.levels.length;
  const done = d.done === all;
  const locked = d.states.every((x) => x === 'lock');
  const [, name = d.title] = d.title.split(' · ');
  const open = () => {
    if (locked) {
      const prev = city.districts[i - 1]?.title.split(' · ').pop();
      showToast(prev ? `Откроется после района ${prev}` : 'Сначала пройди предыдущий город');
      return;
    }
    router.push({ pathname: '/district/[id]', params: { id: d.id } });
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Район ${i + 1}, ${name}, ${d.subtitle ?? ''}, пройдено ${d.done} из ${all}${locked ? ', закрыт' : ''}`}
      onPress={open}
      style={({ pressed }) => [s.card, last && s.cardFinal, here && s.cardHere, locked && { opacity: 0.75 }, pressed && { transform: [{ translateY: 2 }] }]}>
      <View style={s.cardTop}>
        <View style={[s.art, { backgroundColor: last ? '#FDEBC8' : (locked ? '#EEF0F3' : undefined) }]}>
          {last ? <TrophyIcon size={30} color={locked ? '#B9B2A4' : colors.gold} /> : <DistrictIcon index={i} on={!locked} />}
        </View>
        {done ? (
          <View style={[s.badge, { backgroundColor: colors.ok }]}><CheckIcon size={14} color="#fff" /></View>
        ) : here ? (
          <Text style={s.here}>ВЫ ЗДЕСЬ</Text>
        ) : locked ? (
          <View style={[s.badge, { backgroundColor: '#C3CAD4' }]}><LockIcon size={13} color="#fff" /></View>
        ) : null}
      </View>
      <Text style={s.eyebrow} numberOfLines={1}>Район {i + 1}</Text>
      <Text style={s.name} numberOfLines={1}>{name}</Text>
      <Text style={s.sub} numberOfLines={1}>{d.subtitle}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <Bar value={d.done / all} color={done ? colors.ok : colors.gold} height={6} />
        <Text style={s.count}>{d.done}/{all}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  ring: {
    width: 64, height: 64, borderRadius: 32, borderWidth: 4, borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center', justifyContent: 'center',
  },
  ringNum: { fontFamily: fonts.black, fontSize: 20, lineHeight: 22, color: '#fff' },
  ringOf: { fontFamily: fonts.bold, fontSize: 10, color: '#fff', opacity: 0.9 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  card: {
    width: '47.5%', flexGrow: 1, backgroundColor: colors.card, borderRadius: 18, padding: 12, borderWidth: 2, borderColor: 'transparent',
    shadowColor: '#C9D5BF', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  cardHere: { borderColor: colors.blue },
  cardFinal: { borderColor: colors.gold, borderStyle: 'dashed' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  art: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F5EE' },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  here: {
    fontFamily: fonts.black, fontSize: 10, letterSpacing: 0.5, color: '#fff', backgroundColor: colors.blue,
    borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, overflow: 'hidden',
  },
  eyebrow: { fontFamily: fonts.black, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  name: { fontFamily: fonts.black, fontSize: 17, color: colors.ink },
  sub: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  count: { fontFamily: fonts.black, fontSize: 11, color: colors.muted },
});
