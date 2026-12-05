import type { TutorLanguage } from '../types';

/** Light UI chrome dictionary — not a full i18n framework. */
const DICT: Record<
  TutorLanguage,
  {
    languageLabel: string;
    placeholder: string;
    submit: string;
    showSolution: string;
    enterHint: string;
  }
> = {
  en: {
    languageLabel: 'Tutor language',
    placeholder: 'Explain your reasoning…',
    submit: 'Submit',
    showSolution: 'Show Solution',
    enterHint: 'Enter to submit · Shift+Enter for a new line',
  },
  hi: {
    languageLabel: 'ट्यूटर भाषा',
    placeholder: 'अपना तर्क लिखें…',
    submit: 'भेजें',
    showSolution: 'समाधान दिखाएँ',
    enterHint: 'Enter से भेजें · Shift+Enter नई पंक्ति',
  },
  hinglish: {
    languageLabel: 'Tutor language',
    placeholder: 'Apna reasoning explain karo…',
    submit: 'Submit',
    showSolution: 'Show Solution',
    enterHint: 'Enter se submit · Shift+Enter new line',
  },
};

export function chromeFor(lang: TutorLanguage) {
  return DICT[lang] || DICT.en;
}

export const LANGUAGE_OPTIONS: Array<{ id: TutorLanguage; label: string }> = [
  { id: 'en', label: 'EN' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'hinglish', label: 'Hinglish' },
];
