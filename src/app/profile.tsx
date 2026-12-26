// Профиль: статистика, смена учителя, выход, удаление аккаунта
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JourneyLinks } from '@/components/Journey';
import { equipped } from '@/lib/journey';
import { Bar } from '@/components/CourseUI';
import { ApricotIcon, LockIcon, PialaIcon, StarIcon } from '@/components/icons';
import { Decision, Mosaic, silk } from '@/components/Silk';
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
  const [confirm, setConfirm] = useState(false);
  if (!progress) return null;
  const frame = equipped(progress, 'frame');
  const other = progress.avatar === 'alim' ? 'raihan' : 'alim';
  const courseCount = content.levels.filter((l) => progress.levels[l.id]).length;
  const writingCount = WRITING_LEVELS.filter((l) => progress.levels[l.id]).length;
  const account = session?.user.email || session?.user.phone;

  async function remove() {
    const error = await deleteAccount();
    if (error) showToast(error);
  }

  const question = session ? 'Удалить аккаунт?' : 'Удалить прогресс?';
  const warning = session
    ? 'Аккаунт, имя и весь прогресс удалятся с сервера и с этого телефона. Вернуть их будет нельзя.'
    : 'Имя и весь прогресс удалятся с этого телефона. Вернуть их будет нельзя.';

  return (
    <View style={[ui.screen, { paddingTop: insets.top }]}>
      {confirm && <Decision title={question} text={warning} confirm="Удалить" cancel="Отмена"
        icon={<LockIcon color="#fff" size={50} />} onCancel={() => setConfirm(false)} onConfirm={remove} />}
      <TopBar onPress={() => router.back()}><T variant="h2">Профиль</T></TopBar>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingBottom: insets.bottom + 24 }]}>
        <View style={[silk.jewel, ui.row]}>
          <Mosaic />
          <Avatar who={progress.avatar} width={80} height={110}
            style={frame && { borderColor: frame.color, borderWidth: 5 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="h1" style={{ color: colors.card }}>{progress.name}</T>
            <T variant="muted" style={{ color: colors.mint }}>Учитель: {avatarNames[progress.avatar]}</T>
            <T variant="muted" style={{ fontSize: 13, color: colors.card }}>
              {account ? `Вход: ${account}` : isDemo ? 'Демо-режим: прогресс хранится на этом устройстве' : 'Прогресс хранится на этом устройстве'}
            </T>
          </View>
        </View>
        <View style={[ui.row, { gap: 10 }]}>
          <Stat icon={<ApricotIcon size={25} />} value={String(progress.xp)} label="абрикосов" />
          <Stat icon={<StarIcon color={colors.gold} size={25} />} value={`${courseCount} из ${content.levels.length}`} label="уровней" />
          <Stat icon={<PialaIcon size={25} />} value={String(currentStreak(progress, new Date()))} label="дн. подряд" />
        </View>
        <JourneyLinks />
        <View style={silk.paper}>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <T style={{ fontFamily: fonts.black }}>Письмо</T>
            <T variant="muted">{writingCount} из {WRITING_LEVELS.length}</T>
          </View>
          <View style={ui.row}><Bar value={writingCount / WRITING_LEVELS.length} color={colors.sea} /></View>
        </View>
        {!session && !testAuth && (
          <View style={[ui.card, { padding: 16, gap: 10 }]}>
            <T variant="h2">Облачное сохранение</T>
            <T variant="muted">Войди по коду из письма, чтобы перенести уроки, абрикосы и покупки на другой телефон.</T>
            <Button title="Сохранить в аккаунте" onPress={() => router.push('/sign-in')} />
          </View>
        )}
        {(syncState === 'offline' || syncState === 'storage') ? (
          <>
            <T variant="muted">{syncState === 'storage'
              ? 'Не удалось сохранить на устройстве. Проверь свободное место.'
              : 'Нет синхронизации. Локальный прогресс сохранён.'}</T>
            <Button title="Повторить сохранение" onPress={retry} />
          </>
        ) : !!session && (
          <View style={[ui.card, { padding: 16, gap: 10 }]}>
            <T variant="h2">Облачное сохранение</T>
            <T variant="muted">{syncState === 'saved' ? 'Прогресс синхронизирован' : 'Синхронизация…'}</T>
            <Button variant="ghost" title="Синхронизировать" onPress={retry} disabled={syncState !== 'saved'} />
          </View>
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
        <Button variant="ghost" color={colors.redDark} title={session ? 'Удалить аккаунт' : 'Удалить прогресс'} onPress={() => setConfirm(true)} />
        {!!SUPPORT_EMAIL && (
          <T variant="muted" style={{ fontSize: 13, textAlign: 'center' }}>Вопросы и помощь: {SUPPORT_EMAIL}</T>
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <Bubble style={{ flex: 1, alignItems: 'center', borderRadius: 16, paddingHorizontal: 2, gap: 5 }}>
      {icon}
      <Text style={s.value}>{value}</Text>
      <T variant="muted" style={{ fontSize: 12, textAlign: 'center' }}>{label}</T>
    </Bubble>
  );
}

const s = StyleSheet.create({
  value: { fontFamily: fonts.black, fontSize: 17, color: colors.ink, textAlign: 'center' },
});
