import { Badge } from '@quri/ui/badge'
import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'
import { useLocaleStore } from '@/stores/localeStore'
import { formatAnsweredDate } from '../formatAnsweredDate'
import type { Evidence, RecordedAnswer } from '../learnerModel'

function outcomeKey(answer: RecordedAnswer) {
  if (answer.is_skipped) return 'progress_answer_skipped'
  return answer.is_correct ? 'progress_answer_correct' : 'progress_answer_incorrect'
}

interface AnswerEvidenceListProps {
  evidence: Evidence[]
  onTranslationProblemChange: (answerId: string, hasProblem: boolean) => void
}

/** The answers behind a result, with a way to say that a mistake came from the translation. */
export default function AnswerEvidenceList({
  evidence,
  onTranslationProblemChange,
}: Readonly<AnswerEvidenceListProps>) {
  const t = useTranslation()
  const locale = useLocaleStore((s) => s.locale)

  return (
    <ul className="divide-y divide-border">
      {evidence.map(({ answer, status }) => (
        <li key={answer.id} className="space-y-2 py-3">
          <p {...getContentLocaleAttributes(answer.locale)} className="text-sm leading-relaxed">
            {answer.question_text}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-secondary-foreground">
            <Badge variant="outline">{t(outcomeKey(answer))}</Badge>
            <span>{formatAnsweredDate(answer.answered_at, locale)}</span>
            {status === 'replaced' && <span>{t('progress_answer_replaced')}</span>}
            {status === 'translationProblem' && <span>{t('progress_answer_not_counted')}</span>}
            {!answer.is_correct && answer.translation && (
              <button
                type="button"
                className="cursor-pointer underline underline-offset-2"
                onClick={() =>
                  onTranslationProblemChange(answer.id, !answer.has_translation_problem)
                }
              >
                {answer.has_translation_problem
                  ? t('progress_translation_problem_undo')
                  : t('progress_translation_problem_report')}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
