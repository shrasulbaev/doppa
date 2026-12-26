// Вход по номеру телефона или почте: отправляем одноразовый код
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Panorama, silk } from '@/components/Silk';
import { Button, ProgressBar, T, TopBar, ui } from '@/components/ui';
import { newProgress, useStore } from '@/lib/store';
import { phoneAuth, supabase, testAuth } from '@/lib/supabase';
import { colors, fonts } from '@/lib/theme';

type Mode = 'phone' | 'email';

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { startProgress, progress, setChallenge } = useStore();
  const [mode, setMode] = useState<Mode>(phoneAuth ? 'phone' : 'email');
  const [code, setCode] = useState('+7');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    if (busy) return;
    setError('');
    let to: string;
    if (mode === 'phone') {
      const digits = (code + phone).replace(/[^\d]/g, '');
      if (digits.length < 10) return setError('Проверьте номер: не хватает цифр');
      to = `+${digits}`;
    } else {
      to = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return setError('Проверьте адрес почты');
    }
    setBusy(true);
    try {
      if (supabase && !testAuth) {
        const { error } = await supabase.auth.signInWithOtp(mode === 'phone' ? { phone: to } : { email: to });
        if (error) {
          return setError(error.status === 429 ? 'Слишком много запросов. Попробуй чуть позже.' : 'Не удалось отправить код. Проверь адрес или номер и попробуй ещё раз.');
        }
      }
      setChallenge({ mode, to });
      router.push('/verify');
    } catch {
      setError('Проверь подключение к интернету и попробуй ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top }}>
        <TopBar onPress={() => router.back()}><ProgressBar value={1 / 3} /></TopBar>
      </View>
      <ScrollView contentContainerStyle={[ui.pad, { flexGrow: 1, gap: 20, paddingBottom: insets.bottom + 16 }]} keyboardShouldPersistTaps="handled">
        <View style={{ marginHorizontal: -20, marginTop: -16 }}>
          <Panorama who="raihan" compact />
          <View style={silk.front}>
            <T variant="eyebrow">Вход · 1 из 3</T>
            <T variant="h1">Войти в Doppa</T>
            <T variant="muted">Сохраняй уроки и продолжай учиться на другом устройстве.</T>
          </View>
        </View>
        {phoneAuth && <View style={s.seg} accessibilityRole="tablist">
          {(['phone', 'email'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
              onPress={() => { setMode(m); setError(''); }}
              style={[s.segBtn, mode === m && s.segOn]}>
              <Text style={[s.segText, mode === m && { color: colors.blueDark }]}>{m === 'phone' ? 'Телефон' : 'Почта'}</Text>
            </Pressable>
          ))}
        </View>}

        {mode === 'phone' ? (
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Номер телефона</Text>
            <View style={[ui.row, { gap: 8 }]}>
              <TextInput
                accessibilityLabel="Код страны"
                value={code}
                onChangeText={(v) => setCode('+' + v.replace(/[^\d]/g, '').slice(0, 3))}
                keyboardType="phone-pad"
                style={[ui.field, { width: 76, textAlign: 'center', backgroundColor: colors.bg }]}
              />
              <TextInput
                accessibilityLabel="Номер телефона"
                value={phone}
                onChangeText={setPhone}
                placeholder="700 000 00 00"
                placeholderTextColor="#9AA8B6"
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                autoFocus
                onSubmitEditing={send}
                style={[ui.field, { flex: 1 }]}
              />
            </View>
            <T variant="muted" style={{ fontSize: 13 }}>Пришлём SMS с кодом из 6 цифр</T>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Электронная почта</Text>
            <TextInput
              accessibilityLabel="Электронная почта"
              value={email}
              onChangeText={setEmail}
              placeholder="name@mail.ru"
              placeholderTextColor="#9AA8B6"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              autoFocus
              onSubmitEditing={send}
              style={ui.field}
            />
            <T variant="muted" style={{ fontSize: 13 }}>Пришлём письмо с одноразовым кодом</T>
          </View>
        )}

        {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        <View style={{ flex: 1 }} />
        <View style={{ gap: 12 }}>
          <Button title={busy ? 'Отправляем…' : 'Получить код'} onPress={send} disabled={busy} />
          <T variant="muted" style={{ fontSize: 12, textAlign: 'center' }}>
            Продолжая, вы соглашаетесь с{' '}
            <Text accessibilityRole="link" onPress={() => router.push('/privacy')} style={{ color: colors.blueDark, textDecorationLine: 'underline' }}>
              политикой конфиденциальности
            </Text>
          </T>
          {testAuth && !progress && (
            <>
              <T variant="muted" style={{ fontSize: 12, textAlign: 'center' }}>
                Тестовый режим: код никуда не отправляется, на следующем шаге введите 000000.
              </T>
              <Button
                variant="ghost"
                title="Тестовая учётка: все уровни открыты"
                onPress={() => startProgress({ ...newProgress('Тестер', 'alim'), unlockAll: true })}
              />
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: colors.line, borderRadius: 15, padding: 4 },
  segBtn: { flex: 1, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.card },
  segText: { fontFamily: fonts.black, fontSize: 16, color: colors.muted },
});
