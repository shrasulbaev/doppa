import { Tabs } from 'expo-router/tabs';
import { Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { BookIcon, ChatIcon, PathIcon } from '@/components/icons';
import { colors, fonts } from '@/lib/theme';

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const compact = useWindowDimensions().width < 370;
  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontFamily: fonts.black, fontSize: compact ? 10 : 11,
          letterSpacing: compact ? -0.3 : 0, paddingBottom: 5, paddingHorizontal: 0,
        },
        tabBarStyle: { backgroundColor: colors.card, paddingTop: 5, borderTopWidth: 1, borderTopColor: colors.line, height: 64 + bottom },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Уроки', tabBarIcon: ({ color }) => <PathIcon color={String(color)} /> }} />
      <Tabs.Screen
        name="alphabet"
        options={{
          title: 'Письмо',
          tabBarIcon: ({ color }) => <Text style={{ color, fontFamily: fonts.arabic, fontSize: 20, lineHeight: 28 }}>ئە</Text>,
        }}
      />
      <Tabs.Screen name="history" options={{ title: 'История', tabBarIcon: ({ color }) => <BookIcon color={String(color)} /> }} />
      <Tabs.Screen name="phrasebook" options={{ title: 'Разговорник', tabBarIcon: ({ color }) => <ChatIcon color={String(color)} /> }} />
    </Tabs>
  );
}
