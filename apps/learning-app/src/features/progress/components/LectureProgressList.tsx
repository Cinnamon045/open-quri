import { useTranslation } from '@/i18n/messages'
import { getContentLocaleAttributes } from '@/lib/content-locale'
import type { LectureProgress } from '../learnerModel'
import ProgressResultView from './ProgressResultView'

export interface ProgressLecture {
  slug: string
  title: string
  titleLocale?: string
}

interface LectureProgressListProps {
  /** Every lecture of the course, so that untouched ones are visible too */
  lectures: ProgressLecture[]
  progress: LectureProgress[]
  onOpenLecture: (lectureSlug: string) => void
}

export default function LectureProgressList({
  lectures,
  progress,
  onOpenLecture,
}: Readonly<LectureProgressListProps>) {
  const t = useTranslation()
  return (
    <ul className="divide-y divide-border rounded-xl border bg-card">
      {lectures.map((lecture) => {
        const result = progress.find(({ slug }) => slug === lecture.slug)?.result
        return (
          <li key={lecture.slug} className="space-y-2 px-5 py-4">
            <button
              type="button"
              {...getContentLocaleAttributes(lecture.titleLocale)}
              className="cursor-pointer text-start text-sm font-medium underline-offset-2 hover:underline"
              onClick={() => onOpenLecture(lecture.slug)}
            >
              {lecture.title}
            </button>
            {result ? (
              <ProgressResultView result={result} />
            ) : (
              <p className="text-sm text-secondary-foreground">
                {t('progress_lecture_not_started')}
              </p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
