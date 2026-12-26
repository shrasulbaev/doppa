// Верхняя панель вкладок: логотип, пиала (серия), абрикосы (опыт), аватар-профиль.
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useWindowDimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { equipped } from '@/lib/journey';
import { HEART_PRICE, MAX_HEARTS, STREAK_WEEK, STREAK_WEEK_BONUS, currentStreak } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { avatarImages } from './Avatar';
import { Decision } from './Silk';
import { ApricotIcon, LogoIcon, PialaIcon, PomegranateIcon } from './icons';

export function AppHeader() {
  const { progress, hearts, showToast, buyHeart } = useStore();
  const [confirm, setConfirm] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (!progress) return null;
  const streak = currentStreak(progress, new Date());
  const xp = progress.xp;
  const frame = equipped(progress, 'frame');
  const compact = width < 360;
  const digits = String(xp).length + String(streak).length;
  const showName = width >= 196 + (88 + digits * 10) * Math.max(1, fontScale);

  function offerHeart() {
    const about = 'Гранаты — это жизни. За ошибку отдаёшь один, за полчаса вырастает новый.';
    if (hearts >= MAX_HEARTS) return showToast(about);
    if (xp < HEART_PRICE) return showToast(`${about} Гранат можно купить за ${HEART_PRICE} абрикосов.`);
    setConfirm(true);
  }
  return (
    <View style={[s.wrap, { paddingTop: insets.top + 10 }]}>
      {confirm && (
        <Decision title="Купить гранат?" icon={<PomegranateIcon size={54} />}
          text={`Один гранат восстанавливается за 30 минут. Сейчас у тебя ${xp} абрикосов.`}
          confirm={`Купить за ${HEART_PRICE}`} onCancel={() => setConfirm(false)}
          onConfirm={() => buyHeart() && showToast('Гранат куплен!')} />
      )}
      <View style={s.brand}>
        <LogoIcon size={28} />
        {showName && <Text style={[s.brandText, compact && { fontSize: 19 }]}>Doppa</Text>}
      </View>
      <View style={s.stats}>
        <Stat
          label={`Серия: ${streak} дн. подряд`}
          color={colors.blueDark}
          value={streak}
          icon={<PialaIcon />}
          onPress={() => showToast(`Пиала — твоя серия: сколько дней подряд ты занимаешься. Каждые ${STREAK_WEEK} дней — ещё ${STREAK_WEEK_BONUS} абрикосов.`)}
        />
        <Stat
          label={`Гранатов: ${hearts}`}
          color={colors.redDark}
          value={hearts}
          icon={<PomegranateIcon />}
          onPress={() => offerHeart()}
        />
        <Stat
          label={`Опыт: ${progress.xp} абрикосов`}
          color={colors.apricotInk}
          value={progress.xp}
          icon={<ApricotIcon />}
          onPress={() => showToast(`Абрикосы: 20 за новый уровень, 5 за повтор и историю, +5 без ошибок. На базаре есть оформление и гранаты по ${HEART_PRICE}.`)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Профиль"
          onPress={() => router.push('/profile')}
          style={[s.me, frame && { borderColor: frame.color, borderWidth: 3 }, { backgroundColor: progress.avatar === 'alim' ? colors.tint : colors.redTint }]}>
          <Image source={avatarImages[progress.avatar]} style={s.meImg} contentFit="cover" contentPosition="top" />
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ icon, value, color, label, onPress }: {
  icon: React.ReactNode; value: number; color: string; label: string; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.stat} hitSlop={4}>
      {icon}
      <Text style={[s.statText, { color }]}>{value}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12,
    paddingBottom: 10, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.line,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  brandText: { fontFamily: fonts.black, fontSize: 22, color: colors.blue },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 3, minHeight: 44 },
  statText: { fontFamily: fonts.black, fontSize: 15 },
  me: { width: 36, height: 36, borderRadius: 20, overflow: 'hidden', borderWidth: 2, borderColor: colors.line, marginLeft: 2 },
  meImg: { width: '100%', height: '220%' },
});
