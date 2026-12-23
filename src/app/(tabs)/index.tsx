// Главная по макету: Шёлковый путь из 6 городов. Город → районы (Кашгар) или сразу тропинка уровней.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Bar, Hero, PlayIcon } from '@/components/CourseUI';
import { DailyGoal } from '@/components/DailyGoal';
import { CheckIcon, LockIcon, StarIcon } from '@/components/icons';
import { ProverbCard } from '@/components/ProverbCard';
import { ReviewCard } from '@/components/ReviewCard';
import { StreakRescueCard } from '@/components/StreakRescueCard';
import { CITY_INFO, courseMap, type City } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

const ROW = 176;
const NODE_L = 62;
const NODE_R = 0.82;

export default function MapTab() {
  const { content, progress } = useStore();
  const [width, setWidth] = useState(0);
  if (!progress) return null;
  const { cities, current } = courseMap(content, progress.levels, progress.unlockAll);
  const curCity = current?.city ?? cities.length - 1;
  const passed = cities.filter((c) => c.total > 0 && c.done === c.total).length;

  // Дорога змейкой: узлы городов по очереди слева и справа
  const xs = (i: number) => (i % 2 === 0 ? NODE_L : width * NODE_R);
  const ys = (i: number) => 60 + i * ROW;
  let road = width ? `M${xs(0)} 0 L${xs(0)} ${ys(0)}` : '';
  for (let i = 1; i < cities.length && width; i++) {
    const a = ys(i - 1), b = ys(i);
    road += ` C${xs(i - 1)} ${a + 80} ${xs(i)} ${b - 80} ${xs(i)} ${b}`;
  }
  // «Продолжить» сразу открывает текущий уровень, а не экран города
  const goTo = current ? cities[current.city].districts[current.district].levels[current.level]?.id : undefined;
  const doneRoad = width ? road.split(' C').slice(0, curCity + 1).join(' C') : '';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.meadow }} contentContainerStyle={{ paddingBottom: 28 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <Hero eyebrow={`Шёлковый путь · ${cities.length} городов`} title="От первых слов до свободной речи"
          sub={`Город ${curCity + 1} из ${cities.length} · сложность растёт с каждым городом`}>
          <View style={s.segments}>
            {cities.map((c, i) => (
              <View key={c.city} style={[s.segment, { backgroundColor: i < passed || i === curCity ? '#fff' : 'rgba(255,255,255,0.3)' }]} />
            ))}
          </View>
        </Hero>
      </View>
      <StreakRescueCard />
      <DailyGoal card />
      <ProverbCard />
      <ReviewCard />
      <View style={{ height: ROW * cities.length + 10, marginTop: 8 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Svg width={width} height={ROW * cities.length + 10} style={StyleSheet.absoluteFill}>
              <Path d={road} fill="none" stroke="#F4DDA9" strokeWidth={26} strokeLinecap="round" />
              <Path d={road} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
              <Path d={doneRoad} fill="none" stroke={colors.gold} strokeWidth={8} strokeLinecap="round" />
            </Svg>
            {cities.map((c, i) => (
              <CityRow key={c.city} city={c} x={xs(i)} y={ys(i)} width={width} current={i === curCity} goTo={goTo} />
            ))}
          </>
        )}
      </View>
      <Text style={s.note}>Новый город открывается после итогового испытания предыдущего</Text>
    </ScrollView>
  );
}

function openCity(c: City) {
  router.push({ pathname: '/city/[id]', params: { id: String(c.index) } });
}

function CityRow({ city: c, x, y, width, current, goTo }: {
  city: City; x: number; y: number; width: number; current: boolean; goTo?: string;
}) {
  const info = CITY_INFO[c.city] ?? { theme: '', lead: '', tagline: '' };
  const left = x < width / 2;
  const allDone = c.total > 0 && c.done === c.total;
  const size = current ? 80 : 70;
  const tone = allDone ? 'done' : current ? 'cur' : c.locked ? 'lock' : 'open';
  const nodeBg = { done: colors.ok, cur: colors.blue, lock: '#C3CAD4', open: colors.blue }[tone];
  const Icon = tone === 'done' ? CheckIcon : tone === 'lock' ? LockIcon : StarIcon;
  const cardW = width - 40 - size - 12;
  const districts = c.districts.length;
  const sub = districts > 1 ? `${districts} районов · ${c.total} уровней` : info.tagline;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Город ${c.index + 1}: ${c.city}`}
        onPress={() => openCity(c)}
        style={[s.node, {
          left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: nodeBg,
          shadowColor: tone === 'lock' ? '#A3ACB9' : colors.blueDark,
        }, current && s.nodeCur]}>
        <Icon size={current ? 34 : 26} color="#fff" />
      </Pressable>
      <View style={[s.card, { width: cardW, top: y - 62, left: left ? x + size / 2 + 12 : 20 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${c.city}, ${info.theme}, пройдено ${c.done} из ${c.total}`}
          onPress={() => openCity(c)}
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
          <Text style={[s.eyebrow, { color: c.locked ? colors.muted : colors.blue }]} numberOfLines={1}>
            Город {c.index + 1} · {info.theme}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={s.city}>{c.city}</Text>
            {c.locked && <Text style={s.soon}>СКОРО</Text>}
          </View>
          <Text style={s.sub} numberOfLines={2}>{sub}</Text>
          {c.locked ? (
            c.demo.length > 0 && (
              <View style={s.demo}>
                <PlayIcon />
                <Text style={s.demoText}>{c.demo.length} {plural(c.demo.length, 'уровень открыт', 'уровня открыты', 'уровней открыто')}</Text>
              </View>
            )
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <Bar value={c.done / Math.max(1, c.total)} color={allDone ? colors.ok : colors.gold} />
              <Text style={s.count}>{c.done}/{c.total}</Text>
            </View>
          )}
        </Pressable>
        {current && !c.locked && (
          <Pressable
            accessibilityRole="button"
            onPress={() => (goTo ? router.push({ pathname: '/lesson/[levelId]', params: { levelId: goTo } }) : openCity(c))}
            style={({ pressed }) => [s.go, pressed && { transform: [{ translateY: 2 }], shadowOffset: { width: 0, height: 1 } }]}>
            <Text style={s.goText}>{c.done ? 'ПРОДОЛЖИТЬ' : 'НАЧАТЬ'}</Text>
          </Pressable>
        )}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  segments: { flexDirection: 'row', gap: 4, marginTop: 10 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  node: {
    position: 'absolute', borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: 5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  nodeCur: { borderColor: colors.gold },
  card: {
    position: 'absolute', backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12,
    shadowColor: '#C9D5BF', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  eyebrow: { fontFamily: fonts.black, fontSize: 11, letterSpacing: 0.7, textTransform: 'uppercase' },
  city: { fontFamily: fonts.black, fontSize: 20, color: colors.ink },
  soon: {
    fontFamily: fonts.black, fontSize: 11, color: '#8A4B08', backgroundColor: '#FDEBC8', borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden',
  },
  sub: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  count: { fontFamily: fonts.black, fontSize: 12, color: colors.muted },
  demo: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8,
    borderWidth: 2, borderColor: colors.blue, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5,
  },
  demoText: { fontFamily: fonts.black, fontSize: 13, color: colors.blue },
  go: {
    marginTop: 10, backgroundColor: colors.red, borderRadius: 12, paddingVertical: 9, alignItems: 'center',
    shadowColor: colors.redDark, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  goText: { fontFamily: fonts.black, fontSize: 14, letterSpacing: 0.6, color: '#fff' },
  note: {
    marginHorizontal: 16, marginTop: 4, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 12, padding: 10,
    fontFamily: fonts.bold, fontSize: 12, color: colors.muted, textAlign: 'center',
  },
});

function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
}
