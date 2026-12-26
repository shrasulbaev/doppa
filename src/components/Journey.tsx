import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { dailyMissions } from '@/lib/journey';
import { dayKey } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { ApricotIcon } from './icons';
import { Mosaic, silk } from './Silk';
import { T, TopBar, ui } from './ui';

const pages = {
  bazaar: ['Базар', 'Базар'],
  missions: ['Задания', 'Задания дня'],
  achievements: ['Награды', 'Достижения'],
  statistics: ['Статистика', 'Статистика'],
} as const;
type Page = keyof typeof pages;

export function Illustration({ page, size = 42 }: { page: Page; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {page === 'bazaar' && <>
        <Rect x="9" y="22" width="46" height="36" rx="4" fill="#B96837" />
        <Path d="M13 24h38v18H13z" fill="#63364B" />
        <Path d="M8 11Q9 8 13 8H51Q55 8 56 11L62 23H2Z" fill="#FFDB87" />
        <Path d="M2 23l7-14h8l-3 14M26 23l1-15h10l1 15M50 23l-3-14h8l7 14" fill="#EA4750" />
        {[2, 14, 26, 38, 50].map((x, i) => <Path key={x} d={`M${x} 23h12v1a6 6 0 0 1-12 0z`} fill={i % 2 ? '#FFEDBD' : colors.red} />)}
        <Path d="M9 44h46v11H9z" fill="#F3B866" />
        <Path d="M16 49h32" stroke="#C38034" strokeWidth="2" strokeLinecap="round" />
        <Circle cx="20" cy="37" r="5" fill="#F8AB23" /><Circle cx="30" cy="37" r="5" fill="#FF7749" />
        <Path d="M36 35h14q-1 8-7 8t-7-8Z" fill="#66DBC4" />
        <Rect x="6" y="41" width="52" height="5" rx="2" fill="#FFE2A4" />
      </>}
      {page === 'missions' && <>
        <Rect x="6" y="11" width="52" height="48" rx="10" fill="#158794" />
        <Rect x="6" y="9" width="52" height="46" rx="10" fill="#55B9C4" />
        <Path d="M10 23h44v21q0 7-7 7H17q-7 0-7-7Z" fill="#FFFAE6" />
        <Path d="M20 7v9M44 7v9" stroke="#F8A732" strokeWidth="7" strokeLinecap="round" />
        <Path d="M20 36l8 8 16-15" stroke="#118169" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>}
      {page === 'achievements' && <>
        <Path d="M16 35L8 61l12-5 7 6 5-22 6 22 7-6 12 5-9-27Z" fill="#D73854" />
        <Path d="M32 2l9 5 10 2 2 10 5 9-5 9-2 10-10 2-9 5-9-5-10-2-2-10-5-9 5-9 2-10 10-2Z" fill="#F9B136" />
        <Circle cx="32" cy="28" r="19" fill="#E58423" stroke="#FFEC8D" strokeWidth="3" />
        <Path d="M32 13l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z" fill="#FFF5B9" />
      </>}
      {page === 'statistics' && <>
        <Rect x="7" y="35" width="13" height="22" rx="4" fill="#F6A02B" />
        <Rect x="25" y="26" width="13" height="31" rx="4" fill="#35B6B2" />
        <Rect x="43" y="16" width="13" height="41" rx="4" fill="#458DD9" />
        <Path d="M10 25L25 14l8 2 13-10M38 5h9l1 7" stroke="#DE5365" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </Svg>
  );
}

export function JourneyLinks() {
  const { progress, now } = useStore();
  const { width, fontScale } = useWindowDimensions();
  if (!progress) return null;
  const ready = dailyMissions(progress, dayKey(new Date(now))).filter(m => m.ready).length;
  const small = (width - 40) / fontScale < 316;
  return (
    <View style={[ui.card, s.menu]}>
      {(Object.keys(pages) as Page[]).map(page => (
        <Pressable key={page} accessibilityRole="button" accessibilityLabel={pages[page][1]}
          accessibilityHint={page === 'missions' && ready ? `Можно забрать награды, ${ready} шт.` : undefined}
          onPress={() => router.push(`/${page}`)}
          style={({ pressed }) => [s.link, { width: small ? '50%' : '25%' }, pressed && { backgroundColor: colors.tint }]}>
          <View>
            <Illustration page={page} size={38} />
            {page === 'missions' && ready > 0 && <Text style={s.dot}>{ready}</Text>}
          </View>
          <Text style={s.caption}>{pages[page][0]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function JourneyPage({ page, title, detail, children }: {
  page: Page; title: string; detail: string; children: ReactNode;
}) {
  const { progress } = useStore();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={[ui.screen, { paddingTop: top }]}>
      <TopBar onPress={() => router.canGoBack() ? router.back() : router.replace('/')}>
        <T variant="h2" style={{ flex: 1 }}>{pages[page][1]}</T>
        <View style={s.wallet} accessibilityLabel={`Абрикосов: ${progress?.xp}`}>
          <ApricotIcon size={23} />
          <Text style={[ui.label, { color: colors.apricotInk }]}>{progress?.xp}</Text>
        </View>
      </TopBar>
      <ScrollView contentContainerStyle={[ui.pad, { paddingTop: 8, paddingBottom: bottom + 32 }]}>
        <View style={[silk.jewel, ui.row, { gap: 14 }]}>
          <Mosaic />
          <Illustration page={page} size={62} />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h2" style={{ color: colors.card }}>{title}</T>
            <T variant="muted" style={{ color: colors.mint }}>{detail}</T>
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  menu: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 4, overflow: 'hidden' },
  link: { alignItems: 'center', justifyContent: 'center', paddingVertical: 8, gap: 4, borderRadius: 16 },
  caption: { fontFamily: fonts.black, fontSize: 12, color: colors.tile, textAlign: 'center' },
  dot: {
    position: 'absolute', top: -3, right: -9, minWidth: 19, lineHeight: 19, paddingHorizontal: 4, borderRadius: 12,
    overflow: 'hidden', backgroundColor: colors.red, color: colors.card, fontFamily: fonts.black, fontSize: 12, textAlign: 'center',
  },
  wallet: {
    backgroundColor: colors.goldTint, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 6,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
});
