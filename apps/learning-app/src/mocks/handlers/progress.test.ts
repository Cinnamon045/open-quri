import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { setupServer } from 'msw/node'
import type { components } from '@quri/contracts/types'
import { resetQuizSessions } from '../data/quizSessionStore'
import { progressHandlers } from './progress'
import { quizHandlers } from './quiz'

type Schemas = components['schemas']

const server = setupServer(...progressHandlers, ...quizHandlers)
const lectureUrl = '/v1/courses/llm-2026s/lectures/lecture-02/quiz'
const progressUrl = '/v1/courses/llm-2026s/quiz/my-progress'

async function takeQuiz(quizLocale: string): Promise<Schemas['QuizSessionResponse']> {
  const questions: Schemas['QuizQuestionItem'][] = await (
    await fetch(`${lectureUrl}/questions?quiz_locale=${quizLocale}`)
  ).json()
  const response = await fetch(`${lectureUrl}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      quiz_locale: quizLocale,
      answers: questions.map(({ id }) => ({
        question_id: id,
        question_type: 'yes_no',
        answer: 'yes',
        elapsed_ms: 1000,
      })),
    }),
  })
  return response.json()
}

async function getProgress(url = progressUrl): Promise<Schemas['QuizProgressResponse']> {
  return (await fetch(url)).json()
}

function put(url: string, body: unknown) {
  return fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('Quiz progress API handler', () => {
  beforeAll(() => server.listen())
  afterEach(() => resetQuizSessions())
  afterAll(() => server.close())

  it('keeps the page behind each answer and accepts a report on a known question', async () => {
    const { answers } = await takeQuiz('en')
    const [{ question_id, source }] = answers
    expect(source?.material_id).toBe('llm-2026s-lecture-02-mat-1')
    expect((await getProgress()).answers[0].source).toEqual(source)

    const report = (id: string) => put(`/v1/quiz/questions/${id}/my-report`, { reason: 'question' })
    expect((await report(question_id)).status).toBe(204)
    expect((await report('unknown')).status).toBe(404)
  })

  it('has no evidence before the first quiz', async () => {
    expect(await getProgress()).toEqual({ answers: [], topic_confidences: [] })
  })

  it('records every answer with its lecture, topics and result', async () => {
    const result = await takeQuiz('zh')
    const { answers } = await getProgress()

    expect(answers).toHaveLength(10)
    expect(answers[0]).toMatchObject({
      session_id: result.session_id,
      lecture_slug: 'lecture-02',
      locale: 'zh',
      question_text: result.answers[0].question_text,
      is_correct: result.answers[0].is_correct,
      topics: result.answers[0].topics,
      has_translation_problem: false,
    })
  })

  it('gives the same question the same ID in every language', async () => {
    const chinese = await takeQuiz('zh')
    const spanish = await takeQuiz('es')
    const chineseIds = new Set(chinese.answers.map(({ question_id }) => question_id))

    // 13 sample questions and 10 per quiz, so two quizzes always share at least 7
    const shared = spanish.answers.filter(({ question_id }) => chineseIds.has(question_id))
    expect(shared.length).toBeGreaterThanOrEqual(7)
  })

  it('keeps courses apart', async () => {
    await takeQuiz('en')
    expect((await getProgress('/v1/courses/other/quiz/my-progress')).answers).toEqual([])
  })

  it('returns a recorded quiz in the result, history and summary endpoints', async () => {
    const result = await takeQuiz('en')

    const saved = await (await fetch(`/v1/quiz/my-sessions/${result.session_id}`)).json()
    const history = await (await fetch(`${lectureUrl}/my-sessions`)).json()
    const summary = await (await fetch(`${lectureUrl}/summary`)).json()

    expect(saved).toEqual(result)
    expect(history).toMatchObject([{ session_id: result.session_id, score: result.score }])
    expect(summary).toMatchObject({ attempt_count: 1, latest_score: result.score })
  })

  it('sets and clears a translation problem', async () => {
    await takeQuiz('hi')
    const [answer] = (await getProgress()).answers
    const url = `/v1/quiz/my-answers/${answer.id}/translation-problem`

    expect((await put(url, { has_translation_problem: true })).status).toBe(204)
    expect((await getProgress()).answers[0].has_translation_problem).toBe(true)

    await put(url, { has_translation_problem: false })
    expect((await getProgress()).answers[0].has_translation_problem).toBe(false)
  })

  it('returns 404 for a translation problem on an unknown answer', async () => {
    const response = await put('/v1/quiz/my-answers/unknown/translation-problem', {
      has_translation_problem: true,
    })
    expect(response.status).toBe(404)
  })

  it('keeps only the latest confidence for a topic', async () => {
    const url = '/v1/courses/llm-2026s/topics/rag/my-confidence'
    await put(url, { confidence: 'low' })
    await put(url, { confidence: 'high' })
    expect((await getProgress()).topic_confidences).toEqual([
      { topic_slug: 'rag', confidence: 'high' },
    ])
  })
})
