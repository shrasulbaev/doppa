// Цель дня: сколько абрикосов собрано сегодня из DAILY_GOAL.
import { StyleSheet, Text, View } from 'react-native';

import { DAILY_GOAL, GOAL_BONUS, REPEAT_REWARDS_PER_DAY, dayStats } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import type { DayStats } from '@/lib/types';
import { ApricotIcon } from './icons';

/** Полоска цели дня. Без day берёт сегодняшний счёт из прогресса. */
export function DailyGoal({ day, card }: { day?: DayStats; card?: boolean }) {
  const { progress } = useStore();
  const d = day ?? (progress ? dayStats(progress, new Date()) : null);
  if (!d) return null;
  const shown = Math.min(d.earned, DAILY_GOAL);
  const label = d.goal ? `Цель дня выполнена: ${d.earned} абрикосов` : `Цель дня: ${shown} из ${DAILY_GOAL} абрикосов`;
  return (
    <View style={[s.wrap, card && s.card]} accessibilityLabel={label}>
      <View style={s.row}>
        <ApricotIcon size={20} />
        <Text style={s.title}>{d.goal ? 'Цель дня выполнена!' : 'Цель дня'}</Text>
        <Text style={s.count}>{d.goal ? d.earned : `${shown}/${DAILY_GOAL}`}</Text>
      </View>
      <View style={s.bar}>
        <View style={[s.fill, { width: `${(shown / DAILY_GOAL) * 100}%` }, d.goal && { backgroundColor: colors.ok }]} />
      </View>
      {card && (
        <Text style={s.sub}>
          {d.goal
            ? 'Барикалла! Завтра будет новая цель.'
            : `Собери ${DAILY_GOAL} абрикосов за день и получи ещё ${GOAL_BONUS}. Повторы приносят абрикосы ${REPEAT_REWARDS_PER_DAY} раз в день.`}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: 6 },
  card: {
    marginHorizontal: 20, marginTop: 10, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 16,
    backgroundColor: colors.goldTint, borderWidth: 2, borderColor: '#F5D79A',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 16, color: colors.apricotInk },
  count: { fontFamily: fonts.black, fontSize: 15, color: colors.apricotInk },
  bar: { height: 12, borderRadius: 6, backgroundColor: '#F3E2BD', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.gold },
  sub: { fontFamily: fonts.semi, fontSize: 13, color: colors.ink },
});
