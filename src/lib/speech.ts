// Озвучка слов. Записи носителей лежат в Supabase Storage (бакет audio, файлы ug_0001.mp3 …).
// Пока записи не загружены, аватар «проговаривает» слово анимацией, а приложение подсказывает, что голос появится позже.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useStore } from './store';
import { audioUrl } from './supabase';
import type { Word } from './types';

const FALLBACK_TALK_MS = 1400;
let hintShown = false;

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

  // Файла нет в хранилище или сеть недоступна
  useEffect(() => {
    if (status.error && pending.current) {
      pending.current = false;
      noRecording();
    }
  }, [status.error, noRecording]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    Speech.stop().catch(() => {});
  }, []);

  /** opts.tts — если записи нет, прочитать синтезом речи (уровни предложений) */
  const speak = useCallback(
    (word: Word | undefined, opts?: { tts?: boolean }) => {
      ttsText.current = opts?.tts && word ? word.ug : null;
      const uri = audioUrl(word?.audio ?? null);
      if (!uri) {
        noRecording();
        return;
      }
      pending.current = true;
      player.replace({ uri });
      player.seekTo(0).catch(() => {});
      player.play();
    },
    [player, noRecording],
  );

  return { speak, talking: status.playing || fallbackTalking || ttsTalking };
}
