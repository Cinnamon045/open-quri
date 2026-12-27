import { Check, RotateCcw, TrendingUp } from 'lucide-react'
import { useTranslation } from '@/i18n/messages'
import { MIN_QUESTIONS_FOR_RESULT, type ProgressResult } from '../learnerModel'

const LEVELS = {
  review: { icon: RotateCcw, labelKey: 'progress_level_review' },
  developing: { icon: TrendingUp, labelKey: 'progress_level_developing' },
  strong: { icon: Check, labelKey: 'progress_level_strong' },
} as const

/** A result with its evidence count. Below the minimum it says so and shows no percentage. */
export default function ProgressResultView({ result }: Readonly<{ result: ProgressResult }>) {
  const t = useTranslation()

  if (result.kind === 'notEnough') {
    return (
      <p className="text-sm text-secondary-foreground">
        {t('progress_not_enough', { count: result.answered, needed: MIN_QUESTIONS_FOR_RESULT })}
      </p>
    )
  }

  const { icon: Icon, labelKey } = LEVELS[result.level]
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Icon className="size-4" aria-hidden="true" />
          {t(labelKey)}
        </span>
        <span className="text-secondary-foreground">
          {t('progress_result_summary', { correct: result.correct, total: result.total })}{' '}
          <bdi className="font-medium text-foreground tabular-nums">{result.percent}%</bdi>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        <div className="h-full rounded-full bg-accent" style={{ width: `${result.percent}%` }} />
      </div>
    </div>
  )
}
