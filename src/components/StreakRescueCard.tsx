// Спасение серии: вчера пропустил, сегодня ещё не занимался — можно отдать абрикосы, чтобы серия не сгорела.
import { StyleSheet, Text, View } from 'react-native';

import { STREAK_REPAIR_PRICE, repairableStreak } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { useState } from 'react';
import { Decision } from './Silk';
import { Button } from './ui';
import { PialaIcon } from './icons';

export function StreakRescueCard() {
  const { progress, repairStreak, showToast } = useStore();
  const [confirm, setConfirm] = useState(false);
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
        <Button variant="blue" title={`Спасти за ${STREAK_REPAIR_PRICE} абрикосов`} onPress={() => setConfirm(true)} />
      )}
      {confirm && (
        <Decision title="Спасти серию?" icon={<PialaIcon size={54} />} text={`Сохраним серию за ${STREAK_REPAIR_PRICE} абрикосов. Сейчас у тебя ${progress.xp}.`}
          confirm={`Спасти за ${STREAK_REPAIR_PRICE}`} onCancel={() => setConfirm(false)}
          onConfirm={() => repairStreak() && showToast(`Серия спасена: ${days} дн. подряд!`)} />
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
});
