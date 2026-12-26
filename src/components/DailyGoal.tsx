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
        <Text style={s.title}>{d.goal ? 'Цель дня выполнена!' : 'Цель дня'}</Text>
        <ApricotIcon size={19} />
        <Text style={s.count}>{d.goal ? d.earned : `${shown} / ${DAILY_GOAL}`}</Text>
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
    marginHorizontal: 25, marginTop: 21, marginBottom: 4, gap: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 16, color: colors.ink },
  count: { fontFamily: fonts.black, fontSize: 15, color: colors.ink },
  bar: { height: 9, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: colors.gold },
  sub: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18, color: colors.muted },
});
