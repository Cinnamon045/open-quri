import { Info } from 'lucide-react'

import { Button } from '@quri/ui/button'
import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'
import { QUIZ_LANGUAGES, getLanguageName } from '@/features/quiz'

/** `partial`: some questions have no version in the chosen language and come in another one */
export type QuizLanguageStatus = 'loading' | 'ready' | 'partial'

interface QuizStartScreenProps {
  questionCount: number
  lectureTitle: string
  lectureTitleLocale?: string
  quizLocale: string
  languageStatus: QuizLanguageStatus
  onQuizLocaleChange: (locale: string) => void
  onStart: () => void
  onBack: () => void
}

export default function QuizStartScreen({
  questionCount,
  lectureTitle,
  lectureTitleLocale,
  quizLocale,
  languageStatus,
  onQuizLocaleChange,
  onStart,
  onBack,
}: QuizStartScreenProps) {
  const t = useTranslation()
  return (
    <div className="flex h-full items-center justify-center p-4">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border bg-card p-8 shadow-sm">
        {/* 見出し */}
        <div className="text-center">
          <h1 className="text-2xl font-bold">{t('quiz_start_heading')}</h1>
          <p
            {...getContentLocaleAttributes(lectureTitleLocale)}
            className="mt-1 text-sm text-muted-foreground"
          >
            {lectureTitle}
          </p>
        </div>

        {/* callout */}
        <div className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
          <Info className="size-4 shrink-0" aria-hidden="true" />
          {t('quiz_start_callout')}
        </div>

        {/* 説明文 */}
        <div className="space-y-3">
          <p className="text-sm">{t('quiz_start_description')}</p>
          <ul className="list-inside list-disc space-y-1.5 text-sm">
            <li>{t('quiz_start_total_questions', { count: questionCount })}</li>
            <li>{t('quiz_start_records_on_answer')}</li>
            <li>{t('quiz_start_no_back')}</li>
            <li>{t('quiz_start_skippable')}</li>
          </ul>
        </div>

        {/* Quiz language */}
        <div className="space-y-2">
          <label htmlFor="quiz-language" className="text-sm font-medium">
            {t('quiz_start_language_label')}
          </label>
          <select
            id="quiz-language"
            value={quizLocale}
            onChange={(e) => onQuizLocaleChange(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {QUIZ_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code} lang={language.code}>
                {language.local_label}
              </option>
            ))}
          </select>
          {languageStatus === 'partial' && (
            <p role="status" className="text-xs text-muted-foreground">
              {t('quiz_start_language_unavailable', { language: getLanguageName(quizLocale) })}
            </p>
          )}
        </div>

        {/* ボタン */}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onBack}>
            {t('quiz_start_back_button')}
          </Button>
          <Button className="flex-1" onClick={onStart} disabled={languageStatus === 'loading'}>
            {t('quiz_start_begin_button')}
          </Button>
        </div>
      </div>
    </div>
  )
}
