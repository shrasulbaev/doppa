// В каждом городе одна сетка районов, включая доступные заранее пробные уроки.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bar, DistrictIcon, ScreenHeader, TrophyIcon } from '@/components/CourseUI';
import { Mosaic, Panorama, silk } from '@/components/Silk';
import { T, ui } from '@/components/ui';
import { cityViews } from '@/components/cityArt';
import { CheckIcon, LockIcon } from '@/components/icons';
import { CITY_INFO, courseMap, type City, type District } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

export default function CityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const oneColumn = (width - 52) / fontScale < 250;
  const { content, progress } = useStore();
  if (!progress) return null;
  const { cities, current } = courseMap(content, progress.levels, progress.unlockAll);
  const city = cities[Number(id)];
  if (!city) return <Redirect href="/" />;
  const info = CITY_INFO[city.city];
  const previous = cities[city.index - 1]?.city;
  const previewsDone = city.demo.every(l => progress.levels[l.id]);
  const here = current?.city === city.index ? current.district : -1;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title={city.city} />
      <ScrollView contentContainerStyle={{ paddingBottom: 28 + bottom }}>
        <Panorama who={progress.avatar} city={city.city} compact />
        <View style={[silk.front, { marginBottom: 18 }]}>
          <T variant="eyebrow">Город {city.index + 1} из {cities.length} · {info?.theme}</T>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <T variant="h1">{city.city}</T>
            <Text style={s.count}>{city.done} из {city.total}</Text>
          </View>
          <T variant="muted">{info?.tagline}</T>
          {city.locked && (
            <Text style={silk.fine}>
              {previewsDone ? 'Пробные уроки пройдены.' : 'В первом районе доступны два пробных урока.'}
              {` Остальные откроются после города «${previous}».`}
            </Text>
          )}
          <View style={[ui.row, { marginTop: 6 }]}>
            <Bar value={city.done / Math.max(1, city.total)} color={colors.gold} />
          </View>
        </View>
        <View style={s.grid}>
          {city.districts.map((d, i) => (
            <DistrictCard key={d.id} city={city} d={d} i={i} here={i === here} previous={previous}
              single={oneColumn} preview={city.locked && !previewsDone && i === 0} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function DistrictCard({ city, d, i, here, previous, single, preview }: {
  city: City; d: District; i: number; here: boolean; previous?: string; single: boolean; preview: boolean;
}) {
  const last = i === city.districts.length - 1;
  const art = cityViews[city.city]?.icons[i];
  const { showToast } = useStore();
  const all = d.levels.length;
  const done = d.done === all;
  const locked = d.states.every((x) => x === 'lock');
  const [, name = d.title] = d.title.split(' · ');
  const open = () => {
    if (locked) {
      const prev = city.districts[i - 1]?.title.split(' · ').pop();
      showToast(city.locked ? `Сначала пройди город «${previous}»` : `Откроется после района «${prev}»`);
      return;
    }
    router.push({ pathname: '/district/[id]', params: { id: d.id } });
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Район ${i + 1}, ${name}, ${d.subtitle ?? ''}, пройдено ${d.done} из ${all}${locked ? ', закрыт' : preview ? ', доступны пробные уроки' : ''}`}
      onPress={open}
      style={({ pressed }) => [s.card, single && { width: '100%' }, last && s.cardFinal, preview && s.cardPreview, here && s.cardHere, pressed && { transform: [{ translateY: 2 }] }]}>
      {here && <Mosaic />}
      <View style={s.cardTop}>
        <View style={[s.art, last && { backgroundColor: colors.goldTint }, locked && { opacity: 0.72 }]}>
          {art ? <SvgXml xml={art} width={38} height={38} /> :
            last ? <TrophyIcon size={30} color={locked ? '#B9B2A4' : colors.gold} /> : <DistrictIcon index={i} on={!locked} />}
        </View>
        {done ? (
          <View style={[s.badge, { backgroundColor: colors.ok }]}><CheckIcon size={14} color="#fff" /></View>
        ) : here ? (
          <Text style={s.here}>ВЫ ЗДЕСЬ</Text>
        ) : preview ? (
          <Text style={[s.here, { backgroundColor: colors.tint, color: colors.blueDark }]}>ПРОБНЫЕ</Text>
        ) : locked ? (
          <View style={[s.badge, { backgroundColor: colors.bg }]}><LockIcon size={15} color={colors.muted} /></View>
        ) : null}
      </View>
      <Text style={[s.eyebrow, here && { color: colors.mint }]} numberOfLines={1}>Район {i + 1}</Text>
      <Text style={[s.name, here && s.white]}>{name}</Text>
      <Text style={[s.sub, here && s.white, { marginBottom: 8 }]}>{d.subtitle}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 'auto' }}>
        <Bar value={d.done / all} color={done ? colors.ok : colors.gold} height={6} />
        <Text style={[s.count, here && s.white]}>{d.done}/{all}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, paddingTop: 2 },
  card: {
    width: '47%', flexGrow: 1, overflow: 'hidden', backgroundColor: colors.card, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: colors.line,
    shadowColor: colors.line, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  cardPreview: { borderColor: colors.blue },
  cardHere: { backgroundColor: colors.tile, borderColor: colors.tile },
  white: { color: '#fff' },
  cardFinal: { borderColor: colors.gold, borderStyle: 'dashed' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  art: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  badge: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  here: {
    fontFamily: fonts.black, fontSize: 10, textAlign: 'center', flexShrink: 1, color: colors.tile, backgroundColor: colors.mint,
    borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, overflow: 'hidden',
  },
  eyebrow: { fontFamily: fonts.black, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  name: { fontFamily: fonts.black, fontSize: 17, lineHeight: 21, color: colors.ink },
  sub: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  count: { fontFamily: fonts.black, fontSize: 13, color: colors.muted },
});
