import { create } from 'zustand'
import en from './en.json'
import ar from './ar.json'

export type Language = 'en' | 'ar'

type TranslationMap = Record<string, Record<string, string>>

const translations: Record<Language, TranslationMap> = { en, ar }

interface I18nState {
  language: Language
  dir: 'ltr' | 'rtl'
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

export const useI18n = create<I18nState>((set, get) => ({
  language: (localStorage.getItem('reserva-lang') as Language) || 'en',
  dir: (localStorage.getItem('reserva-lang') || 'en') === 'ar' ? 'rtl' : 'ltr',

  setLanguage: (lang: Language) => {
    localStorage.setItem('reserva-lang', lang)
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    document.documentElement.setAttribute('lang', lang)
    set({ language: lang, dir: lang === 'ar' ? 'rtl' : 'ltr' })
  },

  t: (key: string) => {
    const lang = get().language
    const [section, field] = key.split('.')

    const sectionData = translations[lang]?.[section]
    if (sectionData && field in sectionData) {
      return sectionData[field]
    }

    // Fallback to English
    const fallback = translations.en?.[section]
    if (fallback && field in fallback) {
      return fallback[field]
    }

    // Return the key itself as last resort
    return key
  },
}))

/** Convenience function for use outside components */
export function t(key: string): string {
  return useI18n.getState().t(key)
}
