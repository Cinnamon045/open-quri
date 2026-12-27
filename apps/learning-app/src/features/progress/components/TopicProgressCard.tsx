import { useId, useState } from 'react'
import { useTranslation } from '@/i18n/messages'
import { resolveTopicName } from '@/lib/i18n'
import { useLocaleStore } from '@/stores/localeStore'
import { compareConfidence, type ConfidenceLevel, type TopicProgress } from '../learnerModel'
import AnswerEvidenceList from './AnswerEvidenceList'
import ProgressResultView from './ProgressResultView'

const CONFIDENCE_OPTIONS = [
  { value: 'low', labelKey: 'progress_confidence_low' },
  { value: 'medium', labelKey: 'progress_confidence_medium' },
  { value: 'high', labelKey: 'progress_confidence_high' },
] as const

interface TopicProgressCardProps {
  topic: TopicProgress
  onConfidenceChange: (topicSlug: string, confidence: ConfidenceLevel) => void
  onTranslationProblemChange: (answerId: string, hasProblem: boolean) => void
}

/** One topic: the result, the learner's own view of it, and the answers behind it. */
export default function TopicProgressCard({
  topic,
  onConfidenceChange,
  onTranslationProblemChange,
}: Readonly<TopicProgressCardProps>) {
  const t = useTranslation()
  const locale = useLocaleStore((s) => s.locale)
  const [isEvidenceShown, setIsEvidenceShown] = useState(false)
  const confidenceLabelId = useId()
  const difference = compareConfidence(topic.confidence, topic.result)

  return (
    <article className="space-y-4 rounded-xl border bg-card p-5">
      <h3 className="font-medium">
        <bdi>{resolveTopicName(topic.names, locale, topic.slug) ?? topic.slug}</bdi>
      </h3>
      <ProgressResultView result={topic.result} />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span id={confidenceLabelId} className="text-xs text-secondary-foreground">
            {t('progress_confidence_label')}
          </span>
          <div role="group" aria-labelledby={confidenceLabelId} className="flex flex-wrap gap-1">
            {CONFIDENCE_OPTIONS.map(({ value, labelKey }) => (
              <button
                key={value}
                type="button"
                aria-pressed={topic.confidence === value}
                className="cursor-pointer rounded-full border px-3 py-1 text-xs hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                onClick={() => onConfidenceChange(topic.slug, value)}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
        </div>
        {difference && (
          <p className="text-sm">
            {t(
              difference === 'overconfident'
                ? 'progress_confidence_overconfident'
                : 'progress_confidence_underconfident'
            )}
          </p>
        )}
      </div>

      <div>
        <button
          type="button"
          aria-expanded={isEvidenceShown}
          className="cursor-pointer text-sm underline underline-offset-2"
          onClick={() => setIsEvidenceShown((shown) => !shown)}
        >
          {isEvidenceShown
            ? t('progress_hide_answers')
            : t('progress_show_answers', { count: topic.evidence.length })}
        </button>
        {isEvidenceShown && (
          <AnswerEvidenceList
            evidence={topic.evidence}
            onTranslationProblemChange={onTranslationProblemChange}
          />
        )}
      </div>
    </article>
  )
}
