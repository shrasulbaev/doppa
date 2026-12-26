// Политика конфиденциальности: доступна и до входа, и из профиля
import { router } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoryArt } from '@/components/StoryArt';
import { silk } from '@/components/Silk';
import { colors } from '@/lib/theme';
import { T, TopBar, ui } from '@/components/ui';
import { PRIVACY_UPDATED, PRIVACY_URL, privacyPolicy } from '@/lib/legal';

export default function Privacy() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[ui.screen, { paddingTop: insets.top, backgroundColor: colors.paper }]}>
      <TopBar onPress={() => router.back()}><T variant="h2">Конфиденциальность</T></TopBar>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingBottom: insets.bottom + 24 }]}>
        <View style={{ borderRadius: 20, overflow: 'hidden' }}><StoryArt art="book" height={132} /></View>
        <T variant="eyebrow">Обновлено {PRIVACY_UPDATED}</T>
        {privacyPolicy().map((sec) => (
          <View key={sec.title} style={{ gap: 6 }}>
            <View style={silk.ribbon}><T variant="h2">{sec.title}</T></View>
            {sec.paragraphs.map((p) => <T key={p} style={silk.reading}>{p}</T>)}
          </View>
        ))}
        {!!PRIVACY_URL && (
          <Text accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} style={[ui.label, { color: '#1872B8' }]}>
            Открыть политику на сайте
          </Text>
        )}
      </ScrollView>
    </View>
  );
}
