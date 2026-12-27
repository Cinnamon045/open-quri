import { useState } from 'react'
import { Button } from '@quri/ui/button'
import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'
import { useLocaleStore } from '@/stores/localeStore'
import { formatAnsweredDate } from '../formatAnsweredDate'
import { isolateText } from '../isolateText'
import type { QuizAttempt } from '../learnerModel'
import type { ProgressLecture } from './LectureProgressList'

const MAX_ATTEMPTS_SHOWN = 12

interface QuizHistoryProps {
  /** Oldest first */
  attempts: QuizAttempt[]
  lectures: ProgressLecture[]
  onOpenResult: (attempt: QuizAttempt) => void
}

/** Score of each quiz over time. The list below the chart holds the same values as text. */
export default function QuizHistory({
  attempts,
  lectures,
  onOpenResult,
}: Readonly<QuizHistoryProps>) {
  const t = useTranslation()
  const locale = useLocaleStore((s) => s.locale)
  const [activeId, setActiveId] = useState<string | null>(null)

  const shown = attempts.slice(-MAX_ATTEMPTS_SHOWN).map((attempt) => {
    const lecture = lectures.find(({ slug }) => slug === attempt.lectureSlug)
    return {
      attempt,
      date: formatAnsweredDate(attempt.answeredAt, locale),
      title: lecture?.title ?? attempt.lectureSlug,
      titleLocale: lecture?.titleLocale,
      percent: Math.round((attempt.correct / attempt.total) * 100),
    }
  })
  const active = shown.find(({ attempt }) => attempt.sessionId === activeId) ?? shown.at(-1)
  if (!active) return null

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <p className="text-sm">
        <bdi className="font-medium tabular-nums">{active.percent}%</bdi>{' '}
        <span className="text-secondary-foreground">
          {active.date} · <bdi>{active.title}</bdi>
        </span>
      </p>
      <div className="flex gap-3">
        <div
          className="flex h-32 flex-col justify-between text-xs text-secondary-foreground tabular-nums"
          aria-hidden="true"
        >
          <bdi>100%</bdi>
          <bdi>0%</bdi>
        </div>
        <div className="h-32 min-w-0 flex-1 border-y border-border">
          <div className="flex h-full items-stretch gap-0.5" onMouseLeave={() => setActiveId(null)}>
            {shown.map(({ attempt, date, title, percent }) => (
              <button
                key={attempt.sessionId}
                type="button"
                aria-label={t('progress_history_attempt_aria', {
                  date,
                  lecture: isolateText(title),
                  percent,
                })}
                className="flex max-w-12 flex-1 cursor-pointer items-end justify-center rounded-sm hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                onMouseEnter={() => setActiveId(attempt.sessionId)}
                onFocus={() => setActiveId(attempt.sessionId)}
                onBlur={() => setActiveId(null)}
                onClick={() => onOpenResult(attempt)}
              >
                <span
                  className="w-full max-w-5 rounded-t bg-accent"
                  style={{ height: `max(2px, ${percent}%)` }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
      <ul className="divide-y divide-border">
        {[...shown].reverse().map(({ attempt, date, title, titleLocale }) => (
          <li
            key={attempt.sessionId}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm"
          >
            <div className="min-w-0 flex-1 basis-48">
              <p {...getContentLocaleAttributes(titleLocale)} className="truncate">
                {title}
              </p>
              <p className="text-xs text-secondary-foreground">{date}</p>
            </div>
            <span className="text-secondary-foreground">
              {t('progress_result_summary', { correct: attempt.correct, total: attempt.total })}
            </span>
            <Button variant="outline" size="sm" onClick={() => onOpenResult(attempt)}>
              {t('progress_history_view_result')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
