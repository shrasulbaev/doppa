// Спасение серии: вчера пропустил, сегодня ещё не занимался — можно отдать абрикосы, чтобы серия не сгорела.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { STREAK_REPAIR_PRICE, repairableStreak } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { PialaIcon } from './icons';

export function StreakRescueCard() {
  const { progress, repairStreak, showToast } = useStore();
  if (!progress) return null;
  const days = repairableStreak(progress, new Date());
  if (!days) return null;
  const canPay = progress.xp >= STREAK_REPAIR_PRICE;
  return (
    <View style={s.card}>
      <View style={s.row}>
        <PialaIcon />
        <Text style={s.title}>Серия под угрозой</Text>
      </View>
      <Text style={s.sub}>
        Вчера не было занятий, и серия из {days} {days === 1 ? 'дня' : 'дней'} сгорит.{' '}
        {canPay
          ? `Спаси её за ${STREAK_REPAIR_PRICE} абрикосов, до начала урока.`
          : `Чтобы спасти её, нужно ${STREAK_REPAIR_PRICE} абрикосов, у тебя ${progress.xp}.`}
      </Text>
      {canPay && (
        <Pressable
          accessibilityRole="button"
          onPress={() => repairStreak() && showToast(`Серия спасена: ${days} дн. подряд!`)}
          style={({ pressed }) => [s.go, pressed && { transform: [{ translateY: 2 }] }]}>
          <Text style={s.goText}>СПАСТИ ЗА {STREAK_REPAIR_PRICE} АБРИКОСОВ</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: 20, marginTop: 10, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 16, gap: 6,
    backgroundColor: colors.tint, borderWidth: 2, borderColor: '#B9D8F0',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.black, fontSize: 16, color: colors.blueDark },
  sub: { fontFamily: fonts.semi, fontSize: 14, color: colors.ink },
  go: {
    marginTop: 4, backgroundColor: colors.blue, borderRadius: 12, paddingVertical: 9, alignItems: 'center',
    shadowColor: colors.blueDark, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3,
  },
  goText: { fontFamily: fonts.black, fontSize: 14, letterSpacing: 0.6, color: '#fff' },
});
