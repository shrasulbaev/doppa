// Состояние приложения: контент, прогресс ученика и вход через Supabase.
// Прогресс хранится на устройстве и, если человек вошёл, копируется в Supabase.
import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { bundled, fetchRemoteContent, readCachedContent, wordMap } from './content';
import { starsFor } from './lesson';
import { mistakeKey } from './review';
import { isWritingLevel } from './writing';
import { MAX_HEARTS, buyHeart, heartsNow, repairStreak, reward, type Reward } from './rules';
import { supabase } from './supabase';
import type { AvatarId, Course, Progress, Word } from './types';

const PROGRESS_KEY = 'doppa.progress.v1';
/** Для расчёта награды, пока прогресса нет (на деле урок без прогресса не открывается) */
const NO_PROGRESS = { xp: 0, streak: 0, lastActiveOn: null };

function readProgress(): Progress | null {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Progress) : null;
  } catch {
    return null;
  }
}

function writeProgress(p: Progress | null) {
  try {
    if (p) localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    else localStorage.removeItem(PROGRESS_KEY);
  } catch {}
}

export function newProgress(name: string, avatar: AvatarId): Progress {
  return {
    name, avatar, xp: 0, streak: 0, lastActiveOn: null,
    hearts: MAX_HEARTS, heartsUpdatedAt: Date.now(), levels: {}, stories: {},
  };
}

async function pushProgress(userId: string, p: Progress) {
  if (!supabase) return;
  await supabase.from('profiles').upsert({
    id: userId, name: p.name, avatar: p.avatar, xp: p.xp, streak: p.streak,
    last_active_on: p.lastActiveOn, updated_at: new Date().toISOString(),
  });
  // Уровни письменности живут только в приложении, в базе их нет, поэтому их прогресс хранится на устройстве
  const levels = Object.entries(p.levels).filter(([id]) => !isWritingLevel(id)).map(([level_id, v]) => ({
    user_id: userId, level_id, stars: v.stars, completed_at: v.completedAt,
  }));
  if (levels.length) await supabase.from('level_progress').upsert(levels);
  const stories = Object.entries(p.stories).map(([story_id, v]) => ({
    user_id: userId, story_id, completed_at: v.completedAt,
  }));
  if (stories.length) await supabase.from('story_progress').upsert(stories);
}

/** Прогресс из Supabase для вернувшегося ученика, или null, если профиля ещё нет. */
export async function pullProgress(userId: string): Promise<Progress | null> {
  if (!supabase) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (!profile) return null;
  const [{ data: lv }, { data: st }] = await Promise.all([
    supabase.from('level_progress').select('*').eq('user_id', userId),
    supabase.from('story_progress').select('*').eq('user_id', userId),
  ]);
  const p = newProgress(profile.name, profile.avatar);
  p.xp = profile.xp;
  p.streak = profile.streak;
  p.lastActiveOn = profile.last_active_on;
  for (const r of lv ?? []) p.levels[r.level_id] = { stars: r.stars, completedAt: r.completed_at };
  for (const r of st ?? []) p.stories[r.story_id] = { completedAt: r.completed_at };
  return p;
}

type Store = {
  ready: boolean;
  content: Course;
  words: Map<number, Word>;
  session: Session | null;
  progress: Progress | null;
  /** Гранаты с учётом восстановления по времени */
  hearts: number;
  toast: string | null;
  showToast: (text: string) => void;
  startProgress: (p: Progress) => void;
  update: (fn: (p: Progress) => Progress) => void;
  loseHeart: () => void;
  completeLevel: (levelId: string, mistakes: number) => { stars: number; reward: Reward };
  /** Запомнить ошибку для «Работы над ошибками» */
  noteMistake: (levelId: string, ug: string) => void;
  /** Слово исправлено: убрать из «Работы над ошибками» */
  clearMistake: (key: string) => void;
  completeReview: (mistakes: number) => { reward: Reward };
  /** Награда за первую прочитанную историю или null, если её уже читали */
  completeStory: (storyId: string) => Reward | null;
  /** Купить гранат за абрикосы. false, если не хватает абрикосов или гранаты полные. */
  buyHeart: () => boolean;
  /** Спасти серию за абрикосы после одного пропущенного дня. */
  repairStreak: () => boolean;
  signOut: () => Promise<void>;
  /** Удалить аккаунт на сервере (если есть) и весь прогресс на устройстве. Возвращает текст ошибки или null. */
  deleteAccount: () => Promise<string | null>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Без Supabase ждать нечего: сессии нет
  const [ready, setReady] = useState(!supabase);
  const [content, setContent] = useState<Course>(() => readCachedContent() ?? bundled);
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress | null>(readProgress);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionRef = useRef<Session | null>(null);

  useEffect(() => {
    fetchRemoteContent().then((c) => c && setContent(c)).catch(() => {});
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      sessionRef.current = data.session;
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      sessionRef.current = s;
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Раз в минуту пересчитываем гранаты
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const save = useCallback((p: Progress | null) => {
    setProgress(p);
    writeProgress(p);
    const s = sessionRef.current;
    if (p && s) pushProgress(s.user.id, p).catch(() => {});
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const update = useCallback(
    (fn: (p: Progress) => Progress) => {
      const cur = readProgress() ?? progress;
      if (cur) save(fn(cur));
    },
    [progress, save],
  );

  const value = useMemo<Store>(() => {
    const hearts = progress ? heartsNow(progress, now).hearts : MAX_HEARTS;
    return {
      ready, content, words: wordMap(content), session, progress, hearts, toast, showToast, update,
      startProgress: (p) => save(p),
      loseHeart: () =>
        update((p) => {
          const cur = heartsNow(p, Date.now());
          return { ...p, hearts: Math.max(0, cur.hearts - 1), heartsUpdatedAt: cur.hearts >= MAX_HEARTS ? Date.now() : cur.heartsUpdatedAt };
        }),
      completeLevel: (levelId, mistakes) => {
        const stars = starsFor(mistakes);
        const cur = readProgress() ?? progress;
        const kind = cur?.levels[levelId] ? 'repeat' : 'new';
        const now = new Date();
        const r = reward(cur ?? NO_PROGRESS, now, kind, mistakes).reward;
        update((p) => ({
          ...p,
          ...reward(p, now, p.levels[levelId] ? 'repeat' : 'new', mistakes).patch,
          levels: {
            ...p.levels,
            [levelId]: { stars: Math.max(stars, p.levels[levelId]?.stars ?? 0), completedAt: now.toISOString() },
          },
        }));
        return { stars, reward: r };
      },
      noteMistake: (levelId, ug) =>
        update((p) => ({ ...p, mistakes: { ...p.mistakes, [mistakeKey(levelId, ug)]: Date.now() } })),
      clearMistake: (key) =>
        update((p) => {
          if (!p.mistakes?.[key]) return p;
          const { [key]: _gone, ...rest } = p.mistakes;
          return { ...p, mistakes: rest };
        }),
      completeReview: (mistakes) => {
        const now = new Date();
        const cur = readProgress() ?? progress;
        const r = reward(cur ?? NO_PROGRESS, now, 'repeat', mistakes).reward;
        update((p) => ({ ...p, ...reward(p, now, 'repeat', mistakes).patch }));
        return { reward: r };
      },
      completeStory: (storyId) => {
        const cur = readProgress() ?? progress;
        if (!cur || cur.stories[storyId]) return null;
        const now = new Date();
        const r = reward(cur, now, 'story', null).reward;
        update((p) => ({
          ...p,
          ...reward(p, now, 'story', null).patch,
          stories: { ...p.stories, [storyId]: { completedAt: now.toISOString() } },
        }));
        return r;
      },
      buyHeart: () => {
        const cur = readProgress() ?? progress;
        const next = cur && buyHeart(cur, Date.now());
        if (!next) return false;
        update((p) => ({ ...p, ...(buyHeart(p, Date.now()) ?? {}) }));
        setNow(Date.now());
        return true;
      },
      repairStreak: () => {
        const cur = readProgress() ?? progress;
        if (!cur || !repairStreak(cur, new Date())) return false;
        update((p) => ({ ...p, ...(repairStreak(p, new Date()) ?? {}) }));
        return true;
      },
      signOut: async () => {
        if (supabase) await supabase.auth.signOut();
        save(null);
      },
      deleteAccount: async () => {
        const s = sessionRef.current;
        if (supabase && s) {
          const { error } = await supabase.rpc('delete_account');
          if (error) return 'Не получилось удалить аккаунт. Проверьте интернет и попробуйте ещё раз.';
          await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        }
        try {
          localStorage.clear();
        } catch {}
        save(null);
        return null;
      },
    };
  }, [ready, content, session, progress, toast, now, showToast, update, save]);

  return <StoreContext value={value}>{children}</StoreContext>;
}

export function useStore(): Store {
  const s = use(StoreContext);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}
