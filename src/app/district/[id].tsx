// Экран района: тропинка из его уровней.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StarIcon } from '@/components/icons';
import { Button, T, ui } from '@/components/ui';
import { ScreenHeader } from '@/components/CourseUI';
import { DistrictPath } from '@/components/DistrictPath';
import { courseMap } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

export default function DistrictScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content, progress } = useStore();
  if (!progress) return null;
  const { cities } = courseMap(content, progress.levels, progress.unlockAll);
  const city = cities.find((c) => c.districts.some((d) => d.id === id));
  const index = city?.districts.findIndex((d) => d.id === id) ?? -1;
  if (!city || index < 0) return <Redirect href="/" />;
  const d = city.districts[index];
  if (d.states.every(state => state === 'lock')) {
    return <Redirect href={{ pathname: '/city/[id]', params: { id: String(city.index) } }} />;
  }
  const stars = d.levels.reduce((sum, l) => sum + (progress.levels[l.id]?.stars ?? 0), 0);
  const next = city.districts[index + 1];
  const another = cities[city.index + 1];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader title={d.title.split(' · ').pop() ?? d.title} />
      <ScrollView contentContainerStyle={{ paddingBottom: 28 + insets.bottom }}>
        <DistrictPath city={city} district={d} index={index} last={city.index === cities.length - 1 && index === city.districts.length - 1} />
        <View style={[ui.card, { marginHorizontal: 20, marginTop: 16, padding: 14, gap: 6 }]}>
          <View style={ui.row}>
            <T variant="eyebrow" style={{ flex: 1 }}>Пройдено · {d.done} из {d.levels.length}</T>
            <StarIcon size={20} color={colors.gold} />
            <T style={ui.label}>{stars} / {d.levels.length * 3}</T>
          </View>
          <T variant="muted">{city.locked
            ? `Два пробных урока можно повторять. Чтобы идти дальше, пройди город «${cities[city.index - 1].city}».`
            : d.subtitle}</T>
        </View>
        {d.done === d.levels.length && next?.states.some(state => state !== 'lock') && (
          <Button style={{ marginHorizontal: 20, marginTop: 16 }} title={`Дальше · ${next.title.split(' · ').pop()}`}
            onPress={() => router.replace({ pathname: '/district/[id]', params: { id: next.id } })} />
        )}
        {!next && city.done === city.total && another && !another.locked && (
          <Button style={{ marginHorizontal: 20, marginTop: 16 }} title={`В город ${another.city}`}
            onPress={() => router.replace({ pathname: '/city/[id]', params: { id: String(another.index) } })} />
        )}
      </ScrollView>
    </View>
  );
}
