// Общие части экранов города и района по макету: шапка с «назад», иконки районов, полоска прогресса.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { ApricotIcon, BackIcon, PomegranateIcon } from './icons';

export function ScreenHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  const { hearts, progress } = useStore();
  return (
    <View style={[s.head, { paddingTop: insets.top + 6 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Назад" hitSlop={8} onPress={() => router.back()} style={s.back}>
        <BackIcon size={26} color={colors.ink} />
      </Pressable>
      <Text style={s.title} numberOfLines={1}>{title}</Text>
      <View style={s.stat} accessibilityLabel={`Гранатов: ${hearts}`}>
        <PomegranateIcon />
        <Text style={[s.statText, { color: colors.redDark }]}>{hearts}</Text>
      </View>
      <View style={s.stat} accessibilityLabel={`Абрикосов: ${progress?.xp ?? 0}`}>
        <ApricotIcon />
        <Text style={[s.statText, { color: colors.apricotInk }]}>{progress?.xp ?? 0}</Text>
      </View>
    </View>
  );
}

/** Синяя карточка вверху экрана: надзаголовок, заголовок и, если нужно, что-то справа */
export function Hero({ eyebrow, title, sub, right, children }: {
  eyebrow: string; title: string; sub?: string; right?: ReactNode; children?: ReactNode;
}) {
  return (
    <View style={s.hero}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.heroEyebrow}>{eyebrow}</Text>
        <Text style={s.heroTitle}>{title}</Text>
        {children}
        {sub ? <Text style={s.heroSub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Bar({ value, color = colors.gold, track = '#E6ECF4', height = 8 }: {
  value: number; color?: string; track?: string; height?: number;
}) {
  return (
    <View style={{ flex: 1, height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height, backgroundColor: color }} />
    </View>
  );
}

/** Картинки районов Кашгара из макета; цвет — пройден/открыт или серый, если закрыт */
export const DISTRICT_ART: { bg: string; icon: (on: boolean) => ReactNode }[] = [
  { bg: '#E3EED7', icon: (on) => <Path d="M6 36V16a14 14 0 0 1 28 0v20h-8V18a6 6 0 0 0-12 0v18z" fill={on ? '#E9B35A' : '#C3BCAE'} /> },
  {
    bg: '#FBE3DC',
    icon: (on) => (
      <>
        <Path d="M6 19L20 7l14 12v17H6z" fill={on ? '#D98B5F' : '#C3BCAE'} />
        <Rect x={16} y={24} width={8} height={12} rx={4} fill={on ? colors.blue : '#A89F8F'} />
      </>
    ),
  },
  {
    bg: '#FDEBC8',
    icon: (on) => (
      <>
        <Path d="M6 16h28l-3 18H9z" fill={on ? '#E9B35A' : '#B9B2A4'} />
        <Circle cx={15} cy={13} r={5} fill={on ? '#D2394A' : '#C9C2B4'} />
        <Circle cx={25} cy={13} r={5} fill={on ? '#7DB36A' : '#C9C2B4'} />
      </>
    ),
  },
  {
    bg: '#DDEFD6',
    icon: (on) => (
      <>
        <Circle cx={20} cy={16} r={11} fill={on ? '#7DB36A' : '#C3BCAE'} />
        <Rect x={18} y={24} width={4} height={12} fill={on ? '#8A5A3B' : '#A89F8F'} />
      </>
    ),
  },
  {
    bg: '#E2F0FB',
    icon: (on) => (
      <>
        <Rect x={7} y={10} width={26} height={22} rx={3} fill={on ? '#4FA0DC' : '#C3BCAE'} />
        <Path d="M12 15h16M12 21h16M12 27h10" stroke="#FFFFFF" strokeWidth={3} />
      </>
    ),
  },
  {
    bg: '#F3E6D8',
    icon: (on) => (
      <>
        <Path d="M9 17h20v8a10 10 0 0 1-20 0z" fill={on ? '#C9603A' : '#C3BCAE'} />
        <Path d="M29 19h3a3 3 0 0 1 0 6h-3" fill="none" stroke={on ? '#C9603A' : '#C3BCAE'} strokeWidth={3} />
        <Rect x={15} y={11} width={8} height={5} rx={2} fill={on ? '#8A4B08' : '#A89F8F'} />
      </>
    ),
  },
];

export function DistrictIcon({ index, on }: { index: number; on: boolean }) {
  const art = DISTRICT_ART[index % DISTRICT_ART.length];
  return <Svg width={40} height={40} viewBox="0 0 40 40">{art.icon(on)}</Svg>;
}

export function TrophyIcon({ size = 26, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" />
    </Svg>
  );
}

export function PlayIcon({ size = 12, color = colors.blue }: { size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M7 4v16l13-8z" fill={color} /></Svg>;
}

const s = StyleSheet.create({
  head: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 10,
    backgroundColor: colors.card, borderBottomWidth: 2, borderColor: colors.line,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 20, color: colors.ink },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 4 },
  statText: { fontFamily: fonts.black, fontSize: 16 },
  hero: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.blue, borderRadius: 18,
    paddingHorizontal: 18, paddingVertical: 14,
    shadowColor: colors.blueDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4,
  },
  heroEyebrow: { fontFamily: fonts.black, fontSize: 12, letterSpacing: 0.9, textTransform: 'uppercase', color: '#fff', opacity: 0.85 },
  heroTitle: { fontFamily: fonts.black, fontSize: 19, lineHeight: 24, color: '#fff' },
  heroSub: { fontFamily: fonts.bold, fontSize: 12, color: '#fff', opacity: 0.9, marginTop: 4 },
});
