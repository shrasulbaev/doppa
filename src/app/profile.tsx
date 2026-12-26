// Профиль: статистика, смена учителя, выход, удаление аккаунта
import { router } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { Bubble, Button, T, TopBar, ui } from '@/components/ui';
import { WRITING_LEVELS } from '@/lib/writing';
import { currentStreak } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { isDemo, testAuth } from '@/lib/supabase';
import { SUPPORT_EMAIL } from '@/lib/legal';
import { avatarNames, colors, fonts } from '@/lib/theme';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { progress, content, session, changeTeacher, unlockTest, syncState, retry, signOut, deleteAccount, showToast } = useStore();
  if (!progress) return null;
  const other = progress.avatar === 'alim' ? 'raihan' : 'alim';
  const courseCount = content.levels.filter((l) => progress.levels[l.id]).length;
  const writingCount = WRITING_LEVELS.filter((l) => progress.levels[l.id]).length;
  const account = session?.user.email || session?.user.phone;

  async function remove() {
    const error = await deleteAccount();
    if (error) showToast(error);
  }

  function confirmRemove() {
    const title = session ? 'Удалить аккаунт?' : 'Удалить прогресс?';
    const text = session
      ? 'Аккаунт, имя и весь прогресс удалятся с сервера и с этого телефона. Вернуть их будет нельзя.'
      : 'Имя и весь прогресс удалятся с этого телефона. Вернуть их будет нельзя.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${title}\n${text}`)) remove();
      return;
    }
    Alert.alert(title, text, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: remove },
    ]);
  }

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      <TopBar onPress={() => router.back()}><T variant="h2">Профиль</T></TopBar>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingBottom: insets.bottom + 24 }]}>
        <View style={[ui.row, { gap: 16 }]}>
          <Avatar who={progress.avatar} width={96} height={120} />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h1">{progress.name}</T>
            <T variant="muted">Учитель: {avatarNames[progress.avatar]}</T>
            <T variant="muted" style={{ fontSize: 13 }}>
              {account ? `Вход: ${account}` : isDemo ? 'Демо-режим: прогресс хранится на этом устройстве' : 'Прогресс хранится на этом устройстве'}
            </T>
          </View>
        </View>
        <View style={[ui.row, { gap: 10 }]}>
          <Stat value={String(progress.xp)} label="абрикосов" />
          <Stat value={`${courseCount} из ${content.levels.length}`} label="уровней" />
          <Stat value={String(currentStreak(progress, new Date()))} label="дн. подряд" />
        </View>
        <T variant="muted">Письмо · {writingCount} из {WRITING_LEVELS.length}</T>
        {!session && !testAuth && (
          <Button title="Сохранить в аккаунте" onPress={() => router.push('/sign-in')} />
        )}
        {(syncState === 'offline' || syncState === 'storage') ? (
          <>
            <T variant="muted">{syncState === 'storage'
              ? 'Не удалось сохранить на устройстве. Проверь свободное место.'
              : 'Нет синхронизации. Локальный прогресс сохранён.'}</T>
            <Button title="Повторить сохранение" onPress={retry} />
          </>
        ) : !!session && (
          <T variant="muted">{syncState === 'saved' ? 'Прогресс синхронизирован' : 'Синхронизация…'}</T>
        )}
        <Button
          variant="ghost"
          title={`Сменить учителя на ${other === 'alim' ? 'Алима' : 'Райхан'}`}
          onPress={() => changeTeacher(other)}
        />
        {testAuth && (
          <Button
            variant="ghost"
            title={progress.unlockAll ? 'Тест: закрыть непройденные уровни' : 'Тест: открыть все уровни'}
            onPress={() => unlockTest(!progress.unlockAll)}
          />
        )}
        <Button variant="ghost" title="Конфиденциальность" onPress={() => router.push('/privacy')} />
        {!!session && <Button variant="ghost" color={colors.redDark} title="Выйти" onPress={signOut} />}
        <Button variant="ghost" color={colors.redDark} title={session ? 'Удалить аккаунт' : 'Удалить прогресс'} onPress={confirmRemove} />
        {!!SUPPORT_EMAIL && (
          <T variant="muted" style={{ fontSize: 13, textAlign: 'center' }}>Вопросы и помощь: {SUPPORT_EMAIL}</T>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <Bubble style={{ flex: 1, alignItems: 'center', borderRadius: 16, paddingHorizontal: 8 }}>
      <Text style={s.value}>{value}</Text>
      <T variant="muted" style={{ fontSize: 13 }}>{label}</T>
    </Bubble>
  );
}

const s = StyleSheet.create({
  value: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
});
