// Озвучка слов. Записи носителей лежат в Supabase Storage (бакет audio, файлы ug_0001.mp3 …).
// Пока записи не загружены, аватар «проговаривает» слово анимацией, а приложение подсказывает, что голос появится позже.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

import { VOICE_ENABLED } from './features';
import { useStore } from './store';
import { audioUrl } from './supabase';
import type { Word } from './types';

const FALLBACK_TALK_MS = 1400;
let hintShown = false;
/** Записи, которых нет в хранилище: повторно не грузим, сразу читаем синтезом или анимацией */
const missing = new Set<string>();
/** Сколько ждём начала записи, прежде чем считать, что её нет */
const LOAD_TIMEOUT_MS = 3000;

setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});

// Синтез речи для предложений, пока нет записей носителя. Уйгурского голоса на телефонах
// обычно нет, поэтому берём близкий язык с кириллицей: казахский, киргизский, потом русский.
const TTS_LANGS = ['ug', 'kk', 'ky', 'ru'];
let ttsVoice: Promise<{ language: string; voice?: string } | null> | null = null;

function pickVoice() {
  ttsVoice ??= Speech.getAvailableVoicesAsync()
    .then((voices) => {
      for (const lang of TTS_LANGS) {
        const v = voices.find((x) => x.language.toLowerCase().startsWith(lang));
        if (v) return { language: v.language, voice: v.identifier };
      }
      return { language: 'ru-RU' };
    })
    .catch(() => ({ language: 'ru-RU' }));
  return ttsVoice;
}

function speakTts(text: string, onDone: () => void) {
  pickVoice().then((v) => {
    Speech.stop().catch(() => {});
    Speech.speak(text, { ...v, rate: 0.8, onDone, onStopped: onDone, onError: onDone });
  });
}

export function useSpeech() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const { showToast } = useStore();
  const [fallbackTalking, setFallbackTalking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef(false);

  const fakeTalk = useCallback(() => {
    setFallbackTalking(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFallbackTalking(false), FALLBACK_TALK_MS);
  }, []);

  const ttsText = useRef<string | null>(null);
  const [ttsTalking, setTtsTalking] = useState(false);
  const tts = useCallback((text: string) => {
    setTtsTalking(true);
    speakTts(text, () => setTtsTalking(false));
  }, []);

  const noRecording = useCallback(() => {
    // У предложений нет записи — читаем синтезом речи
    if (ttsText.current) {
      tts(ttsText.current);
      return;
    }
    fakeTalk();
    if (!hintShown) {
      hintShown = true;
      showToast('Здесь будет голос носителя. Записи добавим, когда их сделают.');
    }
  }, [fakeTalk, showToast, tts]);

  const current = useRef<string | null>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const failed = useCallback(() => {
    if (!pending.current) return;
    pending.current = false;
    if (loadTimer.current) clearTimeout(loadTimer.current);
    if (current.current) missing.add(current.current);
    noRecording();
  }, [noRecording]);

  // Файла нет в хранилище или сеть недоступна. Смотрим каждое обновление статуса,
  // а не только смену текста ошибки: у второй подряд пропавшей записи текст тот же.
  useEffect(() => {
    if (!pending.current) return;
    if (status.error) failed();
    else if (status.playing) {
      pending.current = false;
      if (loadTimer.current) clearTimeout(loadTimer.current);
    }
  }, [status, failed]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (loadTimer.current) clearTimeout(loadTimer.current);
    Speech.stop().catch(() => {});
  }, []);

  /** opts.tts — если записи нет, прочитать синтезом речи (уровни предложений) */
  const speak = useCallback(
    (word: Word | undefined, opts?: { tts?: boolean }) => {
      // Голос выключен до записей носителей: ни звука, ни подсказки «записи добавим»
      if (!VOICE_ENABLED) return;
      ttsText.current = opts?.tts && word ? word.ug : null;
      const uri = audioUrl(word?.audio ?? null);
      if (!uri || missing.has(uri)) {
        noRecording();
        return;
      }
      pending.current = true;
      if (loadTimer.current) clearTimeout(loadTimer.current);
      loadTimer.current = setTimeout(failed, LOAD_TIMEOUT_MS);
      // Та же запись ещё раз: перематываем в начало и только потом играем, иначе после конца файла тишина
      if (current.current === uri && status.isLoaded) {
        player.seekTo(0).catch(() => {}).finally(() => player.play());
        return;
      }
      current.current = uri;
      player.replace({ uri });
      player.play();
    },
    [player, noRecording, failed, status.isLoaded],
  );

  return { speak, talking: status.playing || fallbackTalking || ttsTalking };
}
