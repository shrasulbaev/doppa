import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { LogoIcon } from '@/components/icons';
import { Panorama, silk } from '@/components/Silk';
import { Button, T, ui } from '@/components/ui';
import { useStore } from '@/lib/store';
import { VOICE_ENABLED } from '@/lib/features';
import { colors, fonts } from '@/lib/theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { session } = useStore();
  const { width, height } = useWindowDimensions();
  if (session) return <Redirect href="/avatar" />;
  const size = Math.round(Math.min(143, width * 0.36, height * 0.18));
  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 18 }}>
      <View style={[s.brand, { paddingTop: insets.top + 14 }]}>
        <LogoIcon size={36} /><Text style={s.brandText}>Doppa</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Panorama />
        <View style={[s.friends, { marginTop: -size * 0.92 }]}>
          <View style={s.friend}>
            <Text style={s.hello}>Салам!</Text>
            <Avatar who="alim" width={size} height={size * 1.6} framed={false} />
          </View>
          <View style={s.friend}>
            <Text style={[s.hello, { color: colors.redDark }]}>Яхшимусиз!</Text>
            <Avatar who="raihan" width={size} height={size * 1.6} framed={false} />
          </View>
        </View>
        <View style={[silk.front, { marginTop: -12, alignItems: 'center', marginBottom: 20 }]}>
          <T variant="eyebrow">С Алимом и Райхан</T>
          <T variant="h1" style={s.center}>Учим уйгурский вместе</T>
          <T variant="muted" style={s.center}>
            {VOICE_ENABLED ? 'Пять минут в день. Слова, буквы, история и голоса носителей.' : 'Пять минут в день. Слова, письмо, истории и разговорник.'}
          </T>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, gap: 10 }}>
        <Button title="Начать" onPress={() => router.push('/avatar')} />
        <Button title="Войти в аккаунт" variant="ghost" onPress={() => router.push('/sign-in')} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 14 },
  brandText: { fontFamily: fonts.black, fontSize: 30, color: colors.blue, letterSpacing: -1 },
  friends: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: '8%' },
  friend: { alignItems: 'center', gap: 5 },
  hello: { fontFamily: fonts.black, color: colors.blueDark, fontSize: 15, backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7, overflow: 'hidden' },
  center: { textAlign: 'center' },
});
