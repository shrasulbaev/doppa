export type AvatarId = 'alim' | 'raihan';

export type Word = {
  id: number;
  topic: string;
  ug: string;
  arabic: string | null;
  latin: string | null;
  ru: string;
  ruShort: string;
  pos: string | null;
  status: string;
  audio: string | null;
  /** Только у фраз грамматических уровней: группа (основа слова), из неё берутся варианты ответа */
  group?: string;
  /** Только у фраз: лишние слова для сборки предложения и варианты для пропуска */
  wrong?: string[];
  /** Только у предложений: какое слово пропустить и лишние русские слова для перевода */
  gap?: string;
  wrongRu?: string[];
  /** arabic — поле ug записано арабской графикой (уроки письменности) */
  script?: 'arabic';
  /** Подсказка под словом при знакомстве: как читается или что значит */
  hint?: string;
  /** Формы буквы в начале, середине и конце слова */
  forms?: string;
};

/** Раздел карты. У Кашгара разделы — районы города, у остальных городов по одному разделу. */
export type Section = { id: string; position: number; title: string; city: string; subtitle?: string };

/**
 * Фраза или форма слова для грамматического уровня, предложение для уровня предложений.
 * wrong — лишние слова для сборки и варианты для пропуска, gap — какое слово пропустить
 * (по умолчанию последнее), wrongRu — лишние русские слова для перевода.
 */
export type Phrase = { ug: string; ru: string; group?: string; wrong?: string[]; gap?: string; wrongRu?: string[] };

/** Задания уровня предложений: сборка, пропуск, перевод на русский, аудирование */
export type SentenceTask = 'build' | 'gap' | 'translate' | 'listen';

/** Объяснение правила в начале грамматического уровня */
export type Rule = { text: string; examples: { ug: string; ru: string }[] };

export type Level = {
  id: string;
  sectionId: string;
  position: number;
  title: string;
  wordIds: number[];
  /** words — урок слов из словаря, phrases — грамматика, sentences — предложения с новыми заданиями */
  kind?: 'words' | 'phrases' | 'sentences';
  rule?: Rule | null;
  items?: Phrase[] | null;
  /** Повторение и испытание: без знакомства, сразу задания */
  review?: boolean;
  /** Сколько слов или предложений из списка брать в один проход (по умолчанию все) */
  count?: number;
  /** Какие задания давать в уровне предложений (по умолчанию все) */
  tasks?: SentenceTask[];
};

export type Letter = { upper: string; arabic: string; exampleWordId: number | null; uyghur: boolean };

export type QuizQuestion = { question: string; options: string[]; answer: number };

export type Story = {
  id: string;
  position: number;
  title: string;
  audience: string;
  minutes: number;
  /** Обложка из sceneArt; незнакомая этой версии приложения показывается книгой */
  art: string;
  wordId: number;
  paragraphs: string[];
  quiz: QuizQuestion[];
};

export type Course = {
  words: Word[];
  sections: Section[];
  levels: Level[];
  letters: Letter[];
  stories: Story[];
};

/** Счёт одного дня для цели дня и лимита повторов */
export type DayStats = {
  /** YYYY-MM-DD по местному времени */
  date: string;
  /** Абрикосов заработано сегодня */
  earned: number;
  /** Повторов сегодня (за первые несколько дают абрикосы) */
  repeats: number;
  /** Цель дня уже выполнена и бонус выдан */
  goal: boolean;
};

export type Activity = {
  lessons: number;
  writing: number;
  perfect: number;
  stories: number;
  earned: number;
  spent: number;
  claimed: string[];
};

export type Journey = {
  days?: Record<string, Activity>;
  medals?: string[];
  owned?: string[];
  sky?: string;
  frame?: string;
};

export type Progress = {
  /** У профилей до версии 1.2 дневника ещё нет. */
  journey?: Journey;
  name: string;
  avatar: AvatarId;
  xp: number;
  streak: number;
  /** День последнего занятия, YYYY-MM-DD по местному времени */
  lastActiveOn: string | null;
  hearts: number;
  /** Когда последний раз восстанавливали гранаты (мс) */
  heartsUpdatedAt: number;
  levels: Record<string, { stars: number; completedAt: string }>;
  stories: Record<string, { completedAt: string }>;
  /** Ошибки для «Работы над ошибками»: ключ «уровень|слово» → когда ошиблись (мс) */
  mistakes?: Record<string, number>;
  /** Сегодняшний счёт: цель дня и лимит повторов. */
  day?: DayStats;
  /** Тестовая учётка: открыты все уровни */
  unlockAll?: boolean;
};
