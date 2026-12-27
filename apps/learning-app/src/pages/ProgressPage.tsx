import { Suspense, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { ErrorBoundary } from 'react-error-boundary'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@quri/ui/button'
import ErrorFallback from '@/components/ErrorFallback'
import { ProgressScreen } from '@/components/screen/progress/progress-screen'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { buildLearnerModel } from '@/features/progress'
import { useTranslation } from '@/i18n/messages'
import { useApi } from '@/lib/api-context'
import { materialPageUrl } from '@/lib/materialPageUrl'
import { useViewTransitionNavigate as useNavigate } from '@/lib/useViewTransitionNavigate'

function ProgressContent({ courseSlug }: Readonly<{ courseSlug: string }>) {
  const t = useTranslation()
  const navigate = useNavigate()
  const $api = useApi()
  const queryClient = useQueryClient()
  const [hasSaveError, setHasSaveError] = useState(false)
  const path = { course_slug: courseSlug }

  const { data: course } = $api.useSuspenseQuery('get', '/v1/courses/{course_slug}', {
    params: { path },
  })
  const { data: lectures } = $api.useSuspenseQuery('get', '/v1/courses/{course_slug}/lectures', {
    params: { path },
  })
  const { data: progress } = $api.useSuspenseQuery(
    'get',
    '/v1/courses/{course_slug}/quiz/my-progress',
    { params: { path } }
  )
  const model = useMemo(() => buildLearnerModel(progress), [progress])

  const saveOptions = {
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['get', '/v1/courses/{course_slug}/quiz/my-progress'],
      }),
    onError: () => setHasSaveError(true),
  }
  const confidenceMutation = $api.useMutation(
    'put',
    '/v1/courses/{course_slug}/topics/{topic_slug}/my-confidence',
    saveOptions
  )
  const translationProblemMutation = $api.useMutation(
    'put',
    '/v1/quiz/my-answers/{answer_id}/translation-problem',
    saveOptions
  )

  const courseUrl = `/courses/${courseSlug}`
  if (course.quiz_disabled === true) return <Navigate to={courseUrl} replace />

  return (
    <>
      <ProgressScreen
        courseTitle={course.title}
        courseTitleLocale={course.title_locale}
        model={model}
        lectures={lectures.map(({ slug, title, title_locale }) => ({
          slug,
          title,
          titleLocale: title_locale,
        }))}
        onBack={() => navigate(courseUrl)}
        onOpenLecture={(slug) => navigate(`${courseUrl}/lectures/${slug}`)}
        onOpenSource={(source) => navigate(materialPageUrl(courseSlug, source))}
        onOpenResult={({ sessionId, lectureSlug }) =>
          navigate(`${courseUrl}/lectures/${lectureSlug}/results/${sessionId}`)
        }
        onConfidenceChange={(topicSlug, confidence) =>
          confidenceMutation.mutate({
            params: { path: { ...path, topic_slug: topicSlug } },
            body: { confidence },
          })
        }
        onTranslationProblemChange={(answerId, hasProblem) =>
          translationProblemMutation.mutate({
            params: { path: { answer_id: answerId } },
            body: { has_translation_problem: hasProblem },
          })
        }
      />
      <Dialog open={hasSaveError} onOpenChange={setHasSaveError}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('progress_save_error_title')}</DialogTitle>
            <DialogDescription>{t('progress_save_error_message')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setHasSaveError(false)}>
              {t('progress_save_error_dismiss')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default function ProgressPage() {
  const t = useTranslation()
  const { courseSlug } = useParams<{ courseSlug: string }>()

  if (!courseSlug) return null

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback} resetKeys={[courseSlug]}>
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            {t('common_loading')}
          </div>
        }
      >
        <ProgressContent courseSlug={courseSlug} />
      </Suspense>
    </ErrorBoundary>
  )
}
