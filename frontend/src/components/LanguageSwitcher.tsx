import { useI18n, type Language } from '@/i18n/index.ts'
import { Globe } from 'lucide-react'

export function LanguageSwitcher({ collapsed }: { collapsed?: boolean }) {
  const { language, setLanguage } = useI18n()

  const toggle = () => {
    const next: Language = language === 'en' ? 'ar' : 'en'
    setLanguage(next)
  }

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-2 text-sm text-stone-400 hover:text-orange-400 transition-colors"
      title={language === 'en' ? 'Switch to Arabic' : 'Switch to English'}
    >
      <Globe size={18} />
      {!collapsed && <span>{language === 'en' ? 'العربية' : 'English'}</span>}
    </button>
  )
}
