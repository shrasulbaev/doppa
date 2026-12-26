// Экран района: тропинка из его уровней.
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { ScreenHeader } from '@/components/CourseUI';
import { DistrictPath } from '@/components/DistrictPath';
import { courseMap } from '@/lib/map';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

export default function DistrictScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content, progress } = useStore();
  if (!progress) return null;
  const { cities } = courseMap(content, progress.levels, progress.unlockAll);
  const city = cities.find((c) => c.districts.some((d) => d.id === id));
  const index = city?.districts.findIndex((d) => d.id === id) ?? -1;
  if (!city || index < 0) return <Redirect href="/" />;
  const d = city.districts[index];
  if (d.states.every((state) => state === 'lock')) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.meadow }}>
      <ScreenHeader title={`${city.city} · ${d.title.split(' · ').pop()}`} />
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <DistrictPath city={city} district={d} index={index} last={city.index === cities.length - 1 && index === city.districts.length - 1} />
      </ScrollView>
    </View>
  );
}
