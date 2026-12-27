import { http, HttpResponse } from 'msw'
import type { components } from '@quri/contracts/types'
import {
  getQuizProgress,
  setTopicConfidence,
  setTranslationProblem,
} from '../data/quizSessionStore'

type Schemas = components['schemas']

export const progressHandlers = [
  http.get<{ courseSlug: string }>('/v1/courses/:courseSlug/quiz/my-progress', ({ params }) =>
    HttpResponse.json(getQuizProgress(params.courseSlug))
  ),

  http.put<{ answerId: string }, Schemas['SetTranslationProblemRequest']>(
    '/v1/quiz/my-answers/:answerId/translation-problem',
    async ({ params, request }) => {
      const body = await request.json()
      return setTranslationProblem(params.answerId, body.has_translation_problem)
        ? new HttpResponse(null, { status: 204 })
        : HttpResponse.json({ detail: 'Answer not found' }, { status: 404 })
    }
  ),

  http.put<{ courseSlug: string; topicSlug: string }, Schemas['SetTopicConfidenceRequest']>(
    '/v1/courses/:courseSlug/topics/:topicSlug/my-confidence',
    async ({ params, request }) => {
      const body = await request.json()
      setTopicConfidence(params.courseSlug, params.topicSlug, body.confidence)
      return new HttpResponse(null, { status: 204 })
    }
  ),
]
