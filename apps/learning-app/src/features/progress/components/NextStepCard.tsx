import { Button } from '@quri/ui/button'
import { useTranslation } from '@/i18n/messages'
import { resolveTopicName } from '@/lib/i18n'
import { useLocaleStore } from '@/stores/localeStore'
import { isolateText } from '../isolateText'
import type { NextStep, RecordedAnswer } from '../learnerModel'

interface NextStepCardProps {
  nextStep: NextStep
  onOpenLecture: (lectureSlug: string) => void
  onOpenSource: (source: NonNullable<RecordedAnswer['source']>) => void
}

/** What to study next, always with the reason. */
export default function NextStepCard({
  nextStep,
  onOpenLecture,
  onOpenSource,
}: Readonly<NextStepCardProps>) {
  const t = useTranslation()
  const locale = useLocaleStore((s) => s.locale)

  if (nextStep.kind === 'allStrong') {
    return <p className="rounded-xl border bg-card p-5 text-sm">{t('progress_next_all_strong')}</p>
  }

  const { topic, lectureSlug, source } = nextStep
  const topicName = isolateText(resolveTopicName(topic.names, locale, topic.slug) ?? topic.slug)
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
      <p className="min-w-0 flex-1 basis-60 text-sm leading-relaxed">
        {nextStep.kind === 'review'
          ? t('progress_next_review', {
              topic: topicName,
              correct: nextStep.result.correct,
              total: nextStep.result.total,
            })
          : t('progress_next_answer_more', { topic: topicName })}
      </p>
      {source ? (
        <Button onClick={() => onOpenSource(source)}>
          {t('progress_next_open_page', { page: source.page_number })}
        </Button>
      ) : (
        <Button onClick={() => onOpenLecture(lectureSlug)}>
          {t('progress_next_open_lecture')}
        </Button>
      )}
    </div>
  )
}
