// Пословица дня на карте: свёрнутая полоска, по нажатию раскрывается текст, перевод и русский аналог.
import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Rosette, silk } from './Silk';
import proverbs from '../../content/proverbs.json';
import { dailyIndex } from '@/lib/rules';
import { colors, fonts } from '@/lib/theme';

type Proverb = { id: number; ug: string; ru: string; note?: string };

export function ProverbCard() {
  const [open, setOpen] = useState(false);
  const list = proverbs as Proverb[];
  const p = list[dailyIndex(new Date(), list.length)];
  if (!p) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={open ? `Пословица дня: ${p.ug}. ${p.ru}` : 'Пословица дня, раскрыть'}
      onPress={() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setOpen((v) => !v);
      }}
      style={s.card}>
      <View style={s.head}>
        <Rosette size={21} color={colors.apricotInk} />
        <Text style={s.eyebrow}>Пословица дня</Text>
        <Svg width={20} height={20} viewBox="0 0 24 24" style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <Path d="M6 9l6 6 6-6" fill="none" stroke={colors.apricotInk} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
      {open && (
        <View style={[s.body, silk.ribbon]}>
          <Text style={s.ug}>{p.ug}</Text>
          <Text style={s.ru}>{p.ru}</Text>
          {p.note ? <Text style={s.note}>{p.note}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    marginHorizontal: 20, marginTop: 12, marginBottom: 4, paddingHorizontal: 18, paddingVertical: 14,
    backgroundColor: colors.goldTint, borderRadius: 16, borderWidth: 1, borderColor: '#F3D9A4',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eyebrow: { fontFamily: fonts.black, flex: 1, fontSize: 16, color: colors.apricotInk },
  body: { marginTop: 14, marginBottom: 6, gap: 4 },
  ug: { fontFamily: fonts.book, fontSize: 22, lineHeight: 30, color: colors.ink },
  ru: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  note: { fontFamily: fonts.semi, fontSize: 13, color: colors.muted },
});
