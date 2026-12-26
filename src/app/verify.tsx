// Подтверждение кода. Вернувшийся ученик сразу попадает на карту, новый — к выбору учителя.
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chapter, silk } from '@/components/Silk';
import { Button, ProgressBar, T, TopBar, ui } from '@/components/ui';
import { useStore } from '@/lib/store';
import { TEST_CODE, supabase, testAuth } from '@/lib/supabase';
import { colors } from '@/lib/theme';

const MIN_DIGITS = 6;

export default function Verify() {
  const insets = useSafeAreaInsets();
  const { challenge } = useStore();
  const { mode, to } = challenge ?? { mode: 'email', to: '' };
  const [code, setCode] = useState('');
  const maxDigits = testAuth || mode === 'phone' ? MIN_DIGITS : 8;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [cooldown, setCooldown] = useState(testAuth ? 0 : 60);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  if (!to || (mode !== 'email' && mode !== 'phone')) return <Redirect href="/sign-in" />;

  async function confirm() {
    if (busy) return;
    setError('');
    if (code.length < MIN_DIGITS) return setError('Введите код целиком');
    if (testAuth || !supabase) {
      if (code !== TEST_CODE) return setError(`В тестовом режиме код: ${TEST_CODE}`);
      return router.push('/avatar');
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp(
        mode === 'phone' ? { phone: to, token: code, type: 'sms' } : { email: to, token: code, type: 'email' },
      );
      // Событие SIGNED_IN загружает профиль. До его получения экран выбора учителя закрыт.
      if (error || !data.session) setError('Код не подошёл. Проверь цифры или запроси новый.');
    } catch {
      setError('Не удалось проверить код. Проверь интернет и попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!supabase || testAuth || busy || cooldown) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp(mode === 'phone' ? { phone: to } : { email: to });
      if (error) return setError('Не удалось отправить новый код. Попробуй чуть позже.');
      setCooldown(60);
      setCode('');
      setError('');
    } catch {
      setError('Проверь интернет и попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top }}>
        <TopBar onPress={() => router.back()}><ProgressBar value={2 / 3} /></TopBar>
      </View>
      <ScrollView contentContainerStyle={[ui.pad, { flexGrow: 1, gap: 20, paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled">
        <Chapter label="Вход · 2 из 3" title="Введите код" />
        <View style={silk.paper}>
          <T variant="muted">{mode === 'phone' ? `Мы отправили SMS на ${to}` : `Мы отправили письмо на ${to}`}</T>
        </View>
        <View style={{ gap: 8 }}>
          <Text style={ui.label}>{mode === 'phone' ? 'Код из SMS' : 'Код из письма'}</Text>
          <View style={{ position: 'relative' }}>
            <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 6 }}>
              {Array.from({ length: Math.max(MIN_DIGITS, code.length) }, (_, i) => (
                <View key={i} style={{ flex: 1, borderWidth: 2, backgroundColor: colors.card, borderRadius: 14,
                  height: 60, alignItems: 'center', justifyContent: 'center', borderColor: i === code.length ? colors.blue : colors.line }}>
                  <T variant="h1" style={{ color: code[i] ? colors.ink : colors.line }}>{code[i] ?? '·'}</T>
                </View>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Код подтверждения"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, maxDigits))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={maxDigits}
              autoFocus
              onSubmitEditing={confirm}
              selection={{ start: code.length, end: code.length }}
              caretHidden
              style={{ position: 'absolute', width: '100%', height: 60, opacity: 0.015, color: 'transparent' }}
            />
          </View>
        </View>
        {testAuth ? (
          <T variant="muted" style={{ fontSize: 14 }}>Тестовый режим: введите {TEST_CODE}.</T>
        ) : cooldown ? (
          <T variant="muted">Запросить код повторно через {cooldown} с</T>
        ) : (
          <Text onPress={resend} accessibilityRole="button" style={[ui.label, { color: '#1872B8' }]}>Отправить код ещё раз</Text>
        )}
        {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        <View style={{ flex: 1 }} />
        <Button title={busy ? 'Проверяем…' : 'Подтвердить'} onPress={confirm} disabled={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
