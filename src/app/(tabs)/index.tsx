import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Bar, PlayIcon } from '@/components/CourseUI';
import { JourneyLinks } from '@/components/Journey';
import { DailyGoal } from '@/components/DailyGoal';
import { CheckIcon, LockIcon, StarIcon } from '@/components/icons';
import { ProverbCard } from '@/components/ProverbCard';
import { ReviewCard } from '@/components/ReviewCard';
import { StreakRescueCard } from '@/components/StreakRescueCard';
import { Chapter, Mosaic, Panorama, silk } from '@/components/Silk';
import { Button, T, ui } from '@/components/ui';
import { CITY_INFO, courseMap, type City } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

function openCity(c: City) {
  router.push({ pathname: '/city/[id]', params: { id: String(c.index) } });
}

export default function MapTab() {
  const { content, progress } = useStore();
  if (!progress) return null;
  const { cities, current } = courseMap(content, progress.levels, progress.unlockAll);
  const city = cities[current?.city ?? cities.length - 1];
  const district = city.districts[current?.district ?? city.districts.length - 1];
  const level = current ? district.levels[current.level] : undefined;
  const size = level?.items?.length ?? level?.wordIds.length ?? 0;
  const count = level?.count ? Math.min(level.count, size) : size;
  const unit = level?.kind === 'sentences' ? ['предложение', 'предложения', 'предложений']
    : level?.kind === 'phrases' ? ['фраза', 'фразы', 'фраз'] : ['слово', 'слова', 'слов'];
  const next = () => level
    ? router.push({ pathname: '/lesson/[levelId]', params: { levelId: level.id } })
    : openCity(city);
  const total = cities.reduce((sum, c) => sum + c.done, 0);

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingBottom: 36 }}>
      <Panorama who={progress.avatar} city={city.city} />
      <View style={silk.front}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Открыть город ${city.city}`} onPress={() => openCity(city)}>
          <View style={ui.row}>
            <T variant="eyebrow" style={{ flex: 1 }}>
              {city.city} · {city.districts.length > 1 ? district.title.split(' · ').pop() : CITY_INFO[city.city]?.theme}
            </T>
            <Text style={s.chevron}>›</Text>
          </View>
          <T variant="h1" style={{ fontSize: 30, lineHeight: 36 }}>{level?.title ?? 'Путь пройден!'}</T>
          <T variant="muted" style={{ marginTop: 4 }}>
            {current
              ? `Урок ${current.level + 1} из ${district.levels.length} · ${count} ${plural(count, unit)}`
              : `Все ${total} ${plural(total, ['урок', 'урока', 'уроков'])} позади. Повторим?`}
          </T>
        </Pressable>
        <Button title={!level ? 'Повторить' : total ? 'Продолжить' : 'Начать'} onPress={next} style={{ marginTop: 8 }} />
      </View>
      <StreakRescueCard />
      <DailyGoal card />
      <View style={{ marginHorizontal: 20, marginTop: 12 }}><JourneyLinks /></View>
      <ProverbCard />
      <ReviewCard />
      <View style={s.route}>
        <Chapter title="Шёлковый путь" label={current ? `Город ${city.index + 1} из ${cities.length}` : 'Все города пройдены'} />
        <View style={{ gap: 4, flexDirection: 'row' }}>
          {cities.map((c) => <View key={c.city} style={[s.segment, { backgroundColor: c.done === c.total ? colors.sea : c === city ? colors.gold : colors.line }]} />)}
        </View>
        {cities.map((c) => <CityRow key={c.city} city={c} active={c === city} last={c === cities[cities.length - 1]} />)}
        <T variant="muted" style={{ textAlign: 'center', fontSize: 14 }}>Новый город открывается после итогового испытания предыдущего.</T>
      </View>
    </ScrollView>
  );
}

function CityRow({ city: c, active, last }: { city: City; active: boolean; last: boolean }) {
  const info = CITY_INFO[c.city];
  const complete = c.done === c.total;
  const Icon = complete ? CheckIcon : c.locked ? LockIcon : StarIcon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Город ${c.index + 1}: ${c.city}, ${info.theme}, пройдено ${c.done} из ${c.total}${c.locked ? ', доступны пробные уроки' : ''}`}
      onPress={() => openCity(c)}
      style={({ pressed }) => [ui.row, pressed && { opacity: 0.8 }]}>
      {!last && <View style={[s.road, complete && { backgroundColor: colors.gold }]} />}
      <View style={[s.node, { backgroundColor: complete ? colors.sea : active ? colors.red : c.locked ? colors.line : colors.blue }]}>
        <Icon size={22} color={c.locked ? colors.muted : '#fff'} />
      </View>
      <View style={[ui.card, s.city, active && silk.jewel]}>
        {active && <Mosaic />}
        <T variant="eyebrow" style={{ color: active ? colors.mint : colors.muted }}>{info.theme}</T>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <T variant="h2" style={active && s.white}>{c.city}</T>
          <Text style={[s.count, active && s.white]}>{c.done} / {c.total}</Text>
        </View>
        <Text style={[silk.fine, active && s.white]}>{c.districts.length > 1 ? `${c.districts.length} ${plural(c.districts.length, ['район', 'района', 'районов'])} · ${c.total} ${plural(c.total, ['уровень', 'уровня', 'уровней'])}` : info.tagline}</Text>
        {c.locked && c.demo.length > 0 ? (
          <View style={[ui.row, { gap: 5 }]}><PlayIcon /><Text style={s.demo}>Пробные уроки · {c.demo.length}</Text></View>
        ) : (
          <View style={{ flexDirection: 'row', marginTop: 4 }}>
            <Bar value={c.done / c.total} track={active ? '#326675' : colors.tint} color={complete ? colors.mint : colors.gold} />
          </View>
        )}
      </View>
    </Pressable>
  );
}

function plural(n: number, [one, few, many]: string[]) {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

const s = StyleSheet.create({
  chevron: { fontFamily: fonts.black, color: colors.blue, fontSize: 23, lineHeight: 24 },
  route: { paddingHorizontal: 20, marginTop: 24, gap: 14 },
  segment: { height: 5, flex: 1, borderRadius: 3 },
  road: { position: 'absolute', top: '50%', left: 21, width: 4, height: '130%', backgroundColor: colors.line },
  node: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 3, borderColor: '#fff' },
  city: { flex: 1, padding: 15, gap: 4 },
  count: { fontFamily: fonts.black, fontSize: 13, color: colors.muted },
  demo: { fontFamily: fonts.black, fontSize: 14, color: colors.blue },
  white: { color: '#fff' },
});
