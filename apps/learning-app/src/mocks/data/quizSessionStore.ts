import type { components } from '@quri/contracts/types'

type Schemas = components['schemas']

interface StoredSession {
  courseSlug: string
  lectureSlug: string
  submittedAt: string
  result: Schemas['QuizSessionResponse']
  /** One recorded answer ID per answer in `result`, in the same order */
  answerIds: string[]
}

interface StoredProgress {
  sessions: StoredSession[]
  translationProblemIds: string[]
  confidences: Array<Schemas['TopicConfidence'] & { courseSlug: string }>
}

const STORAGE_KEY = 'quri-mock-quiz-progress'

// Stands in for the server database, so it has to survive a reload of the mock app
function read(): StoredProgress {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored
    ? (JSON.parse(stored) as StoredProgress)
    : { sessions: [], translationProblemIds: [], confidences: [] }
}

function write(progress: StoredProgress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
}

export function resetQuizSessions(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function saveQuizSession(
  courseSlug: string,
  lectureSlug: string,
  result: Schemas['QuizSessionResponse']
): void {
  const progress = read()
  progress.sessions.push({
    courseSlug,
    lectureSlug,
    submittedAt: new Date().toISOString(),
    result,
    answerIds: result.answers.map(() => crypto.randomUUID()),
  })
  write(progress)
}

export function findQuizSession(sessionId: string): StoredSession | undefined {
  return read().sessions.find(({ result }) => result.session_id === sessionId)
}

/** Oldest first */
export function listQuizSessions(courseSlug: string, lectureSlug: string): StoredSession[] {
  return read().sessions.filter(
    (session) => session.courseSlug === courseSlug && session.lectureSlug === lectureSlug
  )
}

export function getQuizProgress(courseSlug: string): Schemas['QuizProgressResponse'] {
  const { sessions, translationProblemIds, confidences } = read()
  return {
    answers: sessions
      .filter((session) => session.courseSlug === courseSlug)
      .flatMap(({ lectureSlug, submittedAt, result, answerIds }) =>
        result.answers.map((answer, index) => ({
          id: answerIds[index],
          session_id: result.session_id,
          lecture_slug: lectureSlug,
          question_id: answer.question_id,
          question_text: answer.question_text,
          locale: answer.locale,
          translation: answer.translation,
          source: answer.source,
          topics: answer.topics,
          is_correct: answer.is_correct,
          is_skipped: answer.is_skipped,
          has_translation_problem: translationProblemIds.includes(answerIds[index]),
          answered_at: submittedAt,
        }))
      ),
    topic_confidences: confidences
      .filter((entry) => entry.courseSlug === courseSlug)
      .map(({ topic_slug, confidence }) => ({ topic_slug, confidence })),
  }
}

/** Returns false when there is no such answer. */
export function setTranslationProblem(answerId: string, hasProblem: boolean): boolean {
  const progress = read()
  if (!progress.sessions.some(({ answerIds }) => answerIds.includes(answerId))) return false
  const others = progress.translationProblemIds.filter((id) => id !== answerId)
  write({ ...progress, translationProblemIds: hasProblem ? [...others, answerId] : others })
  return true
}

export function setTopicConfidence(
  courseSlug: string,
  topicSlug: string,
  confidence: Schemas['ConfidenceLevel']
): void {
  const progress = read()
  const others = progress.confidences.filter(
    (entry) => entry.courseSlug !== courseSlug || entry.topic_slug !== topicSlug
  )
  write({
    ...progress,
    confidences: [...others, { courseSlug, topic_slug: topicSlug, confidence }],
  })
}
