import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

import { colors } from './theme';
import { bundled, fetchRemoteContent, readCachedContent, wordMap } from './content';
import { achievements, dailyMissions, type Slot } from './journey';
import { starsFor } from './lesson';
import type { Change } from './progress';
import { remote } from './remote';
import { mistakeKey } from './review';
import { MAX_HEARTS, dayKey, heartsNow } from './rules';
import { supabase, testAuth } from './supabase';
import { ProgressLog } from './sync';
import type { AvatarId, Course, Progress } from './types';

export { newProgress } from './progress';

type SyncState = 'loading' | 'saving' | 'saved' | 'offline' | 'storage';
const StoreContext = createContext<ReturnType<typeof useProfile> | null>(null);

// Смена аккаунта пересоздаёт и хранилище, и навигацию. Обновление токена — нет.
export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(testAuth ? null : undefined);
  const [attempt, setAttempt] = useState(0);
  const [timeout, setTimedOut] = useState(false);
  useEffect(() => {
    if (!supabase || testAuth) return;
    const timer = setTimeout(() => {
      setTimedOut(true);
      SplashScreen.hideAsync().catch(() => {});
    }, 15_000);
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      clearTimeout(timer);
      setSession(s);
    });
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [attempt]);
  if (session === undefined && timeout) return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.bg }}>
      <Text style={{ color: colors.blue, fontSize: 28, fontWeight: '900' }}>Doppa</Text>
      <Text style={{ color: colors.ink, fontSize: 21, fontWeight: '700' }}>Не удалось восстановить вход</Text>
      <Text style={{ color: colors.muted, fontSize: 16 }}>Проверь подключение и попробуй ещё раз.</Text>
      <Pressable accessibilityRole="button" style={{ backgroundColor: colors.red, borderRadius: 16, padding: 16 }}
        onPress={() => { setTimedOut(false); setAttempt((n) => n + 1); }}>
        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' }}>Повторить</Text>
      </Pressable>
    </View>
  );
  if (session === undefined) return null;
  return <ProfileProvider key={session?.user.id ?? 'guest'} session={session}>{children}</ProfileProvider>;
}

function ProfileProvider({ session, children }: { session: Session | null; children: ReactNode }) {
  const value = useProfile(session);
  return <StoreContext value={value}>{children}</StoreContext>;
}

function useProfile(session: Session | null) {
  const owner = session?.user.id ?? null;
  const [content, setContent] = useState<Course>(() => readCachedContent() ?? bundled);
  const words = useMemo(() => wordMap(content), [content]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [challenge, setChallenge] = useState<{ mode: 'email' | 'phone'; to: string } | null>(null);
  const [guest, setGuest] = useState<Progress | null>(null);
  const [syncState, setSyncState] = useState<SyncState>('loading');
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  const [reload, setReload] = useState(0);
  const log = useRef<ProgressLog | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const sync = useCallback(async (refresh = false, manual = false) => {
    const current = log.current;
    if (!current) return;
    if (current.unsaved) current.persist();
    if (current.pending || manual) setSyncState('saving');
    try {
      await current.sync(remote, refresh);
      if (log.current !== current) return;
      setProgress(current.progress);
      setSyncState(current.unsaved ? 'storage' : 'saved');
      if (manual && !current.unsaved) showToast('Прогресс синхронизирован');
    } catch {
      if (log.current !== current) return;
      setProgress(current.progress);
      setSyncState(current.unsaved ? 'storage' : 'offline');
      if (current.pending) showToast('Изменения на устройстве. Повторим отправку автоматически.');
    }
  }, [showToast]);

  useEffect(() => {
    // Дожидаемся завершения обработчика Supabase Auth до первого запроса.
    const start = setTimeout(() => {
      try {
        const current = new ProgressLog(localStorage, owner, testAuth);
        setGuest(owner && !current.separateGuest ? new ProgressLog(localStorage, null).progress : null);
        log.current = current;
        setProgress(current.progress);
        setSyncState(owner ? 'loading' : 'saved');
        void sync(true);
        fetchRemoteContent().then((c) => {
          if (c && log.current === current) setContent(c);
        }).catch(() => { /* Остаётся встроенный курс. */ });
      } catch {
        setSyncState('storage');
      }
    }, 0);
    const t = setInterval(() => {
      setNow(Date.now());
      if (log.current?.pending || log.current?.unsaved) void sync(true);
    }, 60_000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(Date.now());
        void sync(true);
      }
    });
    return () => {
      clearTimeout(start);
      log.current?.stop();
      log.current = null;
      clearInterval(t);
      listener.remove();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [owner, sync, reload]);

  function change(op: Change) {
    const current = log.current!;
    const previous = current.progress;
    const result = current.change(op);
    setProgress(current.progress);
    setNow(op.at);
    if (current.unsaved) {
      setSyncState('storage');
      showToast('Не удалось сохранить на устройстве. Проверь свободное место.');
    }
    if (previous && current.progress && !current.unsaved && (op.kind === 'level' || op.kind === 'review')) {
      const date = dayKey(new Date(op.at));
      const before = dailyMissions(previous, date).filter(m => m.ready).length;
      const ready = dailyMissions(current.progress, date).filter(m => m.ready).length;
      const unlocked = new Set(achievements(previous).filter(m => m.unlocked).map(m => m.id));
      const medal = achievements(current.progress).find(m => m.unlocked && !unlocked.has(m.id));
      const notice = [medal && `Достижение «${medal.title}»`, ready > before && 'Забери награду в заданиях дня'].filter(Boolean);
      if (notice.length) showToast(notice.join('\n'));
    }
    if (owner && current.pending) void sync();
    return result;
  }

  const signOut = async () => {
    const current = log.current;
    if (!supabase || !session) return;
    if (current?.pending) {
      await sync(true);
      if (current.pending) return showToast('Перед выходом нужно отправить изменения. Проверь интернет.');
    }
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      current?.forget();
    } catch {
      showToast('Не получилось выйти. Попробуй ещё раз.');
    }
  };

  const deleteAccount = async () => {
    const current = log.current;
    if (!current) return 'Профиль ещё не загружен.';
    try {
      if (owner && supabase) {
        const { error } = await supabase.rpc('delete_account');
        if (error) throw error;
        current.forget();
        const result = await supabase.auth.signOut({ scope: 'local' });
        if (result.error) return 'Аккаунт удалён. Перезапусти приложение, чтобы завершить выход.';
      } else {
        current.forget();
        setProgress(null);
        setReload((n) => n + 1);
      }
      return null;
    } catch {
      return 'Не получилось удалить данные. Проверь интернет и попробуй ещё раз.';
    }
  };

  return {
    ready: syncState !== 'loading' || !!progress,
    session, challenge, setChallenge, content, words, progress, guest, now, toast, showToast, syncState, signOut, deleteAccount,
    retry: () => {
      if (!log.current) setReload((n) => n + 1);
      else void sync(true, !!owner);
    },
    resolveGuest: (merge: boolean) => {
      if (!merge && owner) log.current?.keepGuestSeparate();
      if (merge && guest && owner) {
        change({ kind: 'import', value: guest, at: Date.now() });
        if (log.current?.unsaved) return;
        try {
          new ProgressLog(localStorage, null).forget();
        } catch {
          showToast('Не удалось убрать гостевую копию с устройства.');
          return;
        }
      }
      setGuest(null);
    },
    hearts: progress ? heartsNow(progress, now).hearts : MAX_HEARTS,
    startProgress: (value: Progress) => {
      if (log.current && !log.current.progress && syncState === 'saved') change({ kind: 'import', value, at: Date.now() });
    },
    changeTeacher: (avatar: AvatarId) => change({ kind: 'teacher', avatar, at: Date.now() }),
    unlockTest: (unlock: boolean) => change({ kind: 'test', unlock, at: Date.now() }),
    loseHeart: () => change({ kind: 'heart', at: Date.now() }),
    completeLevel: (id: string, mistakes: number) => ({
      stars: starsFor(mistakes),
      reward: change({ kind: 'level', id, mistakes, at: Date.now() }).reward!,
    }),
    completeStory: (id: string) => change({ kind: 'story', id, at: Date.now() }).reward ?? null,
    completeReview: (mistakes: number) => ({ reward: change({ kind: 'review', mistakes, at: Date.now() }).reward! }),
    noteMistake: (id: string, ug: string) => change({ kind: 'mistake', key: mistakeKey(id, ug), at: Date.now() }),
    clearMistake: (key: string) => change({ kind: 'clear', key, at: Date.now() }),
    purchase: (id: string) => change({ kind: 'purchase', id, at: Date.now() }).changed,
    equip: (slot: Slot, id: string) => change({ kind: 'equip', slot, id, at: Date.now() }).changed,
    claim: (id: string, date: string) => change({ kind: 'claim', date, id, at: Date.now() }).changed,
    buyHeart: () => change({ kind: 'buy', at: Date.now() }).changed,
    repairStreak: () => change({ kind: 'repair', at: Date.now() }).changed,
  };
}

export function useStore() {
  const s = use(StoreContext);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}
