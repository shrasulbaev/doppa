import { useId, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { equipped, type Product } from '@/lib/journey';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import type { AvatarId } from '@/lib/types';
import { Avatar } from './Avatar';
import { gate } from './gate';
import { Button, T, ui } from './ui';

const stars = [
  [21, 19], [57, 30], [85, 16], [99, 49], [147, 27], [188, 43], [224, 12], [241, 38], [314, 22],
].map(([x, y]) => `<path d="M${x} ${y}l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#FFF9D2"/>`).join('');

function paintSky(id: string, theme?: Product, sky = '#9addfa') {
  const base = gate.split('dpSky').join(id).replace('#9addfa', theme?.color ?? sky);
  if (theme?.id === 'sunset') {
    return base.replace('#fff4cd', '#FFE8A4').replace('#91c2ce', '#B58499').replace('#fff0ac', '#FFFBDD')
      .replace('opacity=".82"', 'opacity=".52"');
  }
  if (theme?.id === 'moon') {
    return base.replace('#fff4cd', '#BAA9E6').replace('#91c2ce', '#646B9D').replace('#90b89d', '#476D80')
      .replace('opacity=".82"', 'opacity=".15"').replace('<circle cx="285"', stars + '<circle cx="285"')
      .replace('#fff0ac', '#FFFADC');
  }
  return base;
}

export function SkyPreview({ product }: { product: Product }) {
  const id = 'preview' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={{ width: 82, height: 64, overflow: 'hidden', borderRadius: 15 }}>
      <SvgXml xml={paintSky(id, product)} width="100%" height="100%" preserveAspectRatio="xMaxYMid slice" />
    </View>
  );
}

// Панорама остаётся в пропорциях рисунка на разных ширинах.
export function Panorama({ who, compact, children, city = 0, talking }: {
  who?: AvatarId; compact?: boolean; children?: ReactNode; city?: number; talking?: boolean;
}) {
  const { progress } = useStore();
  const theme = progress && equipped(progress, 'sky');
  const { width } = useWindowDimensions();
  const id = 'sky' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = Math.round(Math.min(440, width) * (compact ? 0.42 : 0.56));
  const palettes = [
    ['#9addfa', '#94bb79', '#ffcd7d'], ['#FFD9A0', '#ADA756', '#E2894F'],
    ['#ADDCE7', '#82BD93', '#F3BB8A'], ['#C6C6F6', '#90BCA9', '#FFC974'],
    ['#FFBF96', '#BBBF83', '#E99667'], ['#A8CEFA', '#6CAB96', '#F8CA9E'],
  ];
  const [sky, trees, wall] = palettes[city] ?? palettes[0];
  const xml = paintSky(id, theme || undefined, sky).replace('#94bb79', trees).replace('#ffcd7d', wall);
  return (
    <View pointerEvents="none" style={{ height, overflow: 'hidden', backgroundColor: colors.tint }}>
      <SvgXml xml={xml} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} />
      {who && (
        <Avatar who={who} talking={talking} width={height * 0.68} height={height * 1.09} framed={false}
          style={{ position: 'absolute', left: '4%', top: '24%' }} />
      )}
      {children}
    </View>
  );
}

export function Rosette({ size = 38, color = colors.gold }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M20 1L26 7H33V14L39 20 33 26V33H26L20 39 14 33H7V26L1 20 7 14V7H14Z" fill={color} />
      <Path d="M20 7L23.5 16.5 33 20 23.5 23.5 20 33 16.5 23.5 7 20 16.5 16.5Z" fill="#fff" />
      <Path d="M20 15L25 20 20 25 15 20Z" fill={color} />
    </Svg>
  );
}

// Два пересекающихся ряда ромбов. Один контур вместо множества отдельных фигур.
const lattice = Array.from({ length: 22 }, (_, i) => `M${i * 28 - 196} 0l196 196m-196 0l196 -196`).join('');
export function Mosaic() {
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 360 196" preserveAspectRatio="xMidYMid slice">
        <Path d={lattice} stroke={colors.mint} strokeOpacity={0.1} fill="none" strokeWidth={1.4} />
      </Svg>
      <View style={{ position: 'absolute', right: -36, top: -24, opacity: 0.12 }}>
        <Rosette size={150} color={colors.mint} />
      </View>
    </View>
  );
}

export function Chapter({ title, detail, label }: { title: string; detail?: string; label?: string }) {
  return (
    <View style={[ui.row, { gap: 14 }]}>
      <View style={{ flex: 1, gap: 4 }}>
        {!!label && <T variant="eyebrow">{label}</T>}
        <T variant="h1">{title}</T>
        {!!detail && <T variant="muted">{detail}</T>}
      </View>
      <Rosette size={39} color={colors.sea} />
    </View>
  );
}

export function Decision({ title, text, icon, confirm, cancel = 'Не сейчас', onCancel, onConfirm }: {
  title: string; text: string; icon: ReactNode; confirm: string; cancel?: string; onCancel: () => void; onConfirm: () => void;
}) {
  const safe = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={[s.scrim, { paddingTop: safe.top + 16, paddingBottom: safe.bottom + 16 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessible={false} />
        <View style={s.dialog} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
            <View style={s.stamp}><Mosaic />{icon}</View>
            <T variant="h1" style={{ textAlign: 'center' }}>{title}</T>
            <Text style={s.detail}>{text}</Text>
            <Button title={confirm} onPress={() => { onCancel(); onConfirm(); }} />
            <Button variant="ghost" title={cancel} onPress={onCancel} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export const silk = StyleSheet.create({
  front: {
    marginTop: -24, marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 23, padding: 18,
    gap: 6, shadowColor: '#234568', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 10,
    elevation: 4, borderWidth: 1, borderColor: colors.line,
  },
  jewel: { backgroundColor: colors.tile, borderRadius: 22, overflow: 'hidden', padding: 18, gap: 8 },
  paper: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.rule, borderRadius: 18, padding: 16, gap: 8 },
  reading: { fontFamily: fonts.book, color: colors.ink, fontSize: 18, lineHeight: 29 },
  ribbon: { borderLeftWidth: 4, borderLeftColor: colors.gold, paddingLeft: 12, gap: 4 },
  fine: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 19, color: colors.muted },
});
const s = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(12,32,54,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  dialog: { width: '100%', maxWidth: 440, flexShrink: 1, backgroundColor: colors.card, borderRadius: 26, overflow: 'hidden' },
  stamp: { alignSelf: 'center', backgroundColor: colors.tile, borderRadius: 26, padding: 15, overflow: 'hidden' },
  detail: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 24, color: colors.muted, textAlign: 'center', marginBottom: 4 },
});
