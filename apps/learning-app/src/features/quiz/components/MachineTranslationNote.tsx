import { useState } from 'react'
import { Badge } from '@quri/ui/badge'
import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'
import { getLanguageName } from '../quizLanguage'
import type { QuizQuestionTranslation } from '../types'

interface MachineTranslationNoteProps {
  translation: QuizQuestionTranslation
}

export default function MachineTranslationNote({ translation }: MachineTranslationNoteProps) {
  const t = useTranslation()
  const [isOriginalShown, setIsOriginalShown] = useState(false)

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="text-xs">
          {t('quiz_translation_machine_badge')}
        </Badge>
        <button
          type="button"
          aria-expanded={isOriginalShown}
          className="cursor-pointer text-xs text-secondary-foreground underline underline-offset-2"
          onClick={() => setIsOriginalShown((shown) => !shown)}
        >
          {isOriginalShown
            ? t('quiz_translation_hide_original')
            : t('quiz_translation_show_original', {
                language: getLanguageName(translation.source_locale),
              })}
        </button>
      </div>
      {isOriginalShown && (
        <p
          {...getContentLocaleAttributes(translation.source_locale)}
          className="mt-2 rounded-lg bg-muted/40 p-3 text-sm leading-relaxed"
        >
          {translation.source_question_text}
        </p>
      )}
    </div>
  )
}
