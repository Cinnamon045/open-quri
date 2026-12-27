import { useId, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@quri/ui/button'
import {
  LectureProgressList,
  NextStepCard,
  QuizHistory,
  TopicProgressCard,
  type ConfidenceLevel,
  type LearnerModel,
  type ProgressLecture,
} from '@/features/progress'
import type { QuizQuestionSource } from '@/features/quiz'
import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'

export interface ProgressScreenProps {
  courseTitle: string
  courseTitleLocale?: string
  model: LearnerModel
  lectures: ProgressLecture[]
  onBack: () => void
  onOpenLecture: (lectureSlug: string) => void
  onOpenSource: (source: QuizQuestionSource) => void
  onOpenResult: (attempt: { sessionId: string; lectureSlug: string }) => void
  onConfidenceChange: (topicSlug: string, confidence: ConfidenceLevel) => void
  onTranslationProblemChange: (answerId: string, hasProblem: boolean) => void
}

function Section({ heading, children }: Readonly<{ heading: string; children: ReactNode }>) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="text-lg font-medium">
        {heading}
      </h2>
      {children}
    </section>
  )
}

/** The open learner view of one course: what the answers say, why, and what to do next. */
export function ProgressScreen({
  courseTitle,
  courseTitleLocale,
  model,
  lectures,
  onBack,
  onOpenLecture,
  onOpenSource,
  onOpenResult,
  onConfidenceChange,
  onTranslationProblemChange,
}: Readonly<ProgressScreenProps>) {
  const t = useTranslation()
  return (
    <div className="h-full overflow-y-auto px-6 py-16">
      <div className="mx-auto w-full max-w-3xl space-y-10">
        <header className="space-y-2">
          <Button variant="ghost" size="sm" className="-ms-3" onClick={onBack}>
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t('progress_back_button')}
          </Button>
          <h1 className="text-2xl font-medium tracking-tight">{t('progress_heading')}</h1>
          <p
            {...getContentLocaleAttributes(courseTitleLocale)}
            className="text-sm text-secondary-foreground"
          >
            {courseTitle}
          </p>
          <p className="text-sm text-secondary-foreground">{t('progress_description')}</p>
        </header>

        {model.nextStep ? (
          <Section heading={t('progress_next_heading')}>
            <NextStepCard
              nextStep={model.nextStep}
              onOpenLecture={onOpenLecture}
              onOpenSource={onOpenSource}
            />
          </Section>
        ) : (
          <div className="space-y-1 rounded-xl border bg-card p-5">
            <p className="font-medium">{t('progress_empty_title')}</p>
            <p className="text-sm text-secondary-foreground">{t('progress_empty_description')}</p>
          </div>
        )}

        {model.topics.length > 0 && (
          <Section heading={t('progress_topics_heading')}>
            {model.topics.map((topic) => (
              <TopicProgressCard
                key={topic.slug}
                topic={topic}
                onConfidenceChange={onConfidenceChange}
                onTranslationProblemChange={onTranslationProblemChange}
              />
            ))}
          </Section>
        )}

        {model.attempts.length > 0 && (
          <Section heading={t('progress_history_heading')}>
            <QuizHistory
              attempts={model.attempts}
              lectures={lectures}
              onOpenResult={onOpenResult}
            />
          </Section>
        )}

        <Section heading={t('progress_lectures_heading')}>
          <LectureProgressList
            lectures={lectures}
            progress={model.lectures}
            onOpenLecture={onOpenLecture}
          />
        </Section>
      </div>
    </div>
  )
}
