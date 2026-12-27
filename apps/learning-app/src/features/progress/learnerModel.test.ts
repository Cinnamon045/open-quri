import { describe, it, expect } from 'vitest'
import {
  MIN_QUESTIONS_FOR_RESULT,
  buildLearnerModel,
  compareConfidence,
  type RecordedAnswer,
} from './learnerModel'

const rag = { slug: 'rag', names: [{ locale: 'en' as const, name: 'RAG' }] }
const llm = { slug: 'llm', names: [{ locale: 'en' as const, name: 'LLM' }] }

let sequence = 0
function answer(overrides: Partial<RecordedAnswer> = {}): RecordedAnswer {
  sequence += 1
  return {
    id: `answer-${sequence}`,
    session_id: 'session-1',
    lecture_slug: 'lecture-01',
    question_id: `question-${sequence}`,
    question_text: 'Question',
    locale: 'en',
    topics: [rag],
    is_correct: true,
    is_skipped: false,
    has_translation_problem: false,
    answered_at: '2027-01-01T00:00:00Z',
    ...overrides,
  }
}

const build = (answers: RecordedAnswer[]) => buildLearnerModel({ answers, topic_confidences: [] })
const many = (count: number, overrides: Partial<RecordedAnswer> = {}) =>
  Array.from({ length: count }, () => answer(overrides))

describe('buildLearnerModel', () => {
  it('has nothing to show and no next step without answers', () => {
    expect(build([])).toEqual({ topics: [], lectures: [], attempts: [], nextStep: null })
  })

  it('gives no result below the minimum number of questions, instead of a misleading score', () => {
    const [topic] = build(many(MIN_QUESTIONS_FOR_RESULT - 1, { is_correct: false })).topics
    expect(topic.result).toEqual({ kind: 'notEnough', answered: 2 })
  })

  it.each([
    [2, 5, 'review'],
    [3, 5, 'developing'],
    [4, 5, 'strong'],
  ])('%i correct of %i is "%s"', (correct, total, level) => {
    const [topic] = build([
      ...many(correct),
      ...many(total - correct, { is_correct: false }),
    ]).topics
    expect(topic.result).toMatchObject({ kind: 'measured', correct, total, level })
  })

  it('counts only the latest answer to a question, whatever the order or language', () => {
    const old = { answered_at: '2027-01-01T00:00:00Z', is_correct: false, locale: 'ja' }
    const recent = { answered_at: '2027-01-08T00:00:00Z', is_correct: true, locale: 'zh' }
    const ids = ['a', 'b', 'c']
    const [topic] = build([
      ...ids.map((question_id) => answer({ question_id, ...recent })),
      ...ids.map((question_id) => answer({ question_id, ...old })),
    ]).topics

    expect(topic.result).toMatchObject({ correct: 3, total: 3 })
    expect(topic.evidence.map((e) => e.status)).toEqual([
      'counted',
      'counted',
      'counted',
      'replaced',
      'replaced',
      'replaced',
    ])
  })

  it('leaves out answers with a translation problem but keeps them as evidence', () => {
    const [topic] = build([
      ...many(3),
      answer({ is_correct: false, has_translation_problem: true }),
    ]).topics
    expect(topic.result).toMatchObject({ correct: 3, total: 3 })
    expect(topic.evidence.filter((e) => e.status === 'translationProblem')).toHaveLength(1)
  })

  it('goes back to the earlier answer when the latest one had a translation problem', () => {
    const [topic] = build([
      ...many(2),
      answer({ question_id: 'a', answered_at: '2027-01-01T00:00:00Z' }),
      answer({
        question_id: 'a',
        answered_at: '2027-01-08T00:00:00Z',
        is_correct: false,
        has_translation_problem: true,
      }),
    ]).topics
    expect(topic.result).toMatchObject({ correct: 3, total: 3 })
  })

  it('counts a skipped question as not yet correct', () => {
    const [topic] = build([...many(2), answer({ is_correct: false, is_skipped: true })]).topics
    expect(topic.result).toMatchObject({ correct: 2, total: 3 })
  })

  it('reports each lecture separately', () => {
    const { lectures } = build([...many(3), answer({ lecture_slug: 'lecture-02' })])
    expect(lectures).toEqual([
      { slug: 'lecture-01', result: expect.objectContaining({ kind: 'measured', total: 3 }) },
      { slug: 'lecture-02', result: { kind: 'notEnough', answered: 1 } },
    ])
  })

  it('keeps the score of each quiz as it was taken, oldest first', () => {
    const { attempts } = build([
      answer({ session_id: 'new', answered_at: '2027-01-08T00:00:00Z' }),
      answer({ session_id: 'old', answered_at: '2027-01-01T00:00:00Z', is_correct: false }),
      answer({ session_id: 'old', answered_at: '2027-01-01T00:00:00Z' }),
    ])
    expect(attempts).toMatchObject([
      { sessionId: 'old', correct: 1, total: 2 },
      { sessionId: 'new', correct: 1, total: 1 },
    ])
  })

  describe('next step', () => {
    it('is the lowest result, on the page of the latest mistake', () => {
      const source = { material_id: 'slides', page_number: 4 }
      const { nextStep } = build([
        ...many(1, { topics: [llm] }),
        ...many(2, { topics: [llm], is_correct: false, lecture_slug: 'lecture-02', source }),
        ...many(2),
        answer({ is_correct: false }),
      ])
      expect(nextStep).toMatchObject({
        kind: 'review',
        topic: { slug: 'llm' },
        lectureSlug: 'lecture-02',
        source,
      })
    })

    it('asks for more answers when no result needs review', () => {
      const { nextStep } = build([...many(3), answer({ topics: [llm] })])
      expect(nextStep).toMatchObject({ kind: 'answerMore', topic: { slug: 'llm' } })
    })

    it('says so when every topic is strong', () => {
      expect(build(many(3)).nextStep).toEqual({ kind: 'allStrong' })
    })

    it('does not send the learner to review only because of a translation problem', () => {
      const { nextStep } = build([
        ...many(3),
        ...many(3, { is_correct: false, has_translation_problem: true }),
      ])
      expect(nextStep).toEqual({ kind: 'allStrong' })
    })
  })
})

describe('compareConfidence', () => {
  const measured = (level: 'review' | 'developing' | 'strong') => ({
    kind: 'measured' as const,
    correct: 1,
    total: 3,
    percent: 33,
    level,
  })

  it('points out a clear difference between feeling and results', () => {
    expect(compareConfidence('high', measured('review'))).toBe('overconfident')
    expect(compareConfidence('low', measured('strong'))).toBe('underconfident')
  })

  it('stays silent when they agree, or when there is nothing to compare', () => {
    expect(compareConfidence('high', measured('strong'))).toBeNull()
    expect(compareConfidence('high', { kind: 'notEnough', answered: 1 })).toBeNull()
    expect(compareConfidence(undefined, measured('review'))).toBeNull()
  })
})
