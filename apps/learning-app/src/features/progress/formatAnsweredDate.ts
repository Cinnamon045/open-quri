import { toUiLocale, type Locale } from '@/stores/localeStore'

export function formatAnsweredDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(toUiLocale(locale), { dateStyle: 'medium' }).format(
    new Date(isoDate)
  )
}
