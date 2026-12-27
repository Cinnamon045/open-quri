import type { components } from '@quri/contracts/types'

type Schemas = components['schemas']
export type RecordedAnswer = Schemas['RecordedQuizAnswer']
export type ConfidenceLevel = Schemas['ConfidenceLevel']

/** Different questions needed before a result is shown, so that one or two answers never look like a score. */
export const MIN_QUESTIONS_FOR_RESULT = 3
const DEVELOPING_FROM_PERCENT = 60
const STRONG_FROM_PERCENT = 80

export type ResultLevel = 'review' | 'developing' | 'strong'

export type ProgressResult =
  | { kind: 'notEnough'; answered: number }
  | { kind: 'measured'; correct: number; total: number; percent: number; level: ResultLevel }

/** `replaced`: the learner answered the same question again later. */
export type EvidenceStatus = 'counted' | 'replaced' | 'translationProblem'

export interface Evidence {
  answer: RecordedAnswer
  status: EvidenceStatus
}

export interface TopicProgress {
  slug: string
  names: RecordedAnswer['topics'][number]['names']
  result: ProgressResult
  /** Every answer on the topic, newest first */
  evidence: Evidence[]
  confidence?: ConfidenceLevel
}

export interface LectureProgress {
  slug: string
  result: ProgressResult
}

export interface QuizAttempt {
  sessionId: string
  lectureSlug: string
  answeredAt: string
  correct: number
  total: number
}

/** Where to study. `source` is missing when the page is unknown. */
interface StudyPlace {
  lectureSlug: string
  source?: RecordedAnswer['source']
}

export type NextStep =
  | ({
      kind: 'review'
      topic: TopicProgress
      result: Extract<ProgressResult, { kind: 'measured' }>
    } & StudyPlace)
  | ({ kind: 'answerMore'; topic: TopicProgress } & StudyPlace)
  | { kind: 'allStrong' }

export interface LearnerModel {
  topics: TopicProgress[]
  lectures: LectureProgress[]
  attempts: QuizAttempt[]
  nextStep: NextStep | null
}

function newestFirst(answers: readonly RecordedAnswer[]): RecordedAnswer[] {
  return answers
    .map((answer, index) => ({ answer, index, time: Date.parse(answer.answered_at) }))
    .sort((a, b) => b.time - a.time || b.index - a.index)
    .map(({ answer }) => answer)
}

/** Only the latest answer to each question counts, and answers with a translation problem never do. */
function toEvidence(sortedAnswers: readonly RecordedAnswer[]): Evidence[] {
  const countedQuestions = new Set<string>()
  return sortedAnswers.map((answer) => {
    if (answer.has_translation_problem) return { answer, status: 'translationProblem' }
    if (countedQuestions.has(answer.question_id)) return { answer, status: 'replaced' }
    countedQuestions.add(answer.question_id)
    return { answer, status: 'counted' }
  })
}

function toLevel(percent: number): ResultLevel {
  if (percent >= STRONG_FROM_PERCENT) return 'strong'
  return percent >= DEVELOPING_FROM_PERCENT ? 'developing' : 'review'
}

function toResult(evidence: readonly Evidence[]): ProgressResult {
  const counted = evidence.filter(({ status }) => status === 'counted')
  if (counted.length < MIN_QUESTIONS_FOR_RESULT) {
    return { kind: 'notEnough', answered: counted.length }
  }
  const correct = counted.filter(({ answer }) => answer.is_correct).length
  const percent = Math.round((correct / counted.length) * 100)
  return { kind: 'measured', correct, total: counted.length, percent, level: toLevel(percent) }
}

function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return groups
}

function buildAttempts(answers: readonly RecordedAnswer[]): QuizAttempt[] {
  return [...groupBy(answers, (answer) => answer.session_id)]
    .map(([sessionId, session]) => ({
      sessionId,
      lectureSlug: session[0].lecture_slug,
      answeredAt: session[0].answered_at,
      correct: session.filter((answer) => answer.is_correct).length,
      total: session.length,
    }))
    .sort((a, b) => Date.parse(a.answeredAt) - Date.parse(b.answeredAt))
}

/** Where the latest counted mistake comes from, or the latest answer when there is none. */
function placeToStudy(topic: TopicProgress): StudyPlace {
  const mistake = topic.evidence.find(
    ({ answer, status }) => status === 'counted' && !answer.is_correct
  )
  const { lecture_slug, source } = (mistake ?? topic.evidence[0]).answer
  return { lectureSlug: lecture_slug, source }
}

function chooseNextStep(topics: readonly TopicProgress[]): NextStep | null {
  if (topics.length === 0) return null

  const reviews = topics
    .flatMap((topic) =>
      topic.result.kind === 'measured' && topic.result.level !== 'strong'
        ? [{ topic, result: topic.result }]
        : []
    )
    .sort((a, b) => a.result.percent - b.result.percent)
  if (reviews.length > 0) {
    return { kind: 'review', ...reviews[0], ...placeToStudy(reviews[0].topic) }
  }

  const unmeasured = topics.find((topic) => topic.result.kind === 'notEnough')
  if (unmeasured) {
    return { kind: 'answerMore', topic: unmeasured, ...placeToStudy(unmeasured) }
  }
  return { kind: 'allStrong' }
}

/** Turns recorded answers into the progress shown to the learner. No model or service decides a score. */
export function buildLearnerModel({
  answers,
  topic_confidences: confidences,
}: Schemas['QuizProgressResponse']): LearnerModel {
  const sorted = newestFirst(answers)
  const byTopic = groupBy(
    sorted.flatMap((answer) => answer.topics.map((topic) => ({ topic, answer }))),
    ({ topic }) => topic.slug
  )
  const topics = [...byTopic].map(([slug, entries]): TopicProgress => {
    const evidence = toEvidence(entries.map(({ answer }) => answer))
    return {
      slug,
      names: entries[0].topic.names,
      result: toResult(evidence),
      evidence,
      confidence: confidences.find(({ topic_slug }) => topic_slug === slug)?.confidence,
    }
  })
  const lectures = [...groupBy(sorted, (answer) => answer.lecture_slug)]
    .map(([slug, entries]) => ({ slug, result: toResult(toEvidence(entries)) }))
    .sort((a, b) => a.slug.localeCompare(b.slug))

  return { topics, lectures, attempts: buildAttempts(answers), nextStep: chooseNextStep(topics) }
}

/** Tells the learner when their own feeling and their results clearly differ. */
export function compareConfidence(
  confidence: ConfidenceLevel | undefined,
  result: ProgressResult
): 'overconfident' | 'underconfident' | null {
  if (result.kind === 'notEnough') return null
  if (confidence === 'high' && result.level === 'review') return 'overconfident'
  if (confidence === 'low' && result.level === 'strong') return 'underconfident'
  return null
}
