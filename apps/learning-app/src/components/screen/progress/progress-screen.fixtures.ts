import type { components } from '@quri/contracts/types'
import type { ProgressLecture } from '@/features/progress'

type Progress = components['schemas']['QuizProgressResponse']
type Answer = Progress['answers'][number]

export const lectures: ProgressLecture[] = [
  { slug: 'lecture-01', title: 'Foundation Models', titleLocale: 'en' },
  { slug: 'lecture-02', title: 'AI Agents', titleLocale: 'en' },
  { slug: 'lecture-03', title: 'Evaluation', titleLocale: 'en' },
]

const topics = {
  rag: { slug: 'rag', names: [{ locale: 'en' as const, name: 'Retrieval (RAG)' }] },
  prompting: { slug: 'prompting', names: [{ locale: 'en' as const, name: 'Prompting' }] },
  training: { slug: 'training', names: [{ locale: 'en' as const, name: 'Training' }] },
}

function answer(
  id: string,
  topic: keyof typeof topics,
  isCorrect: boolean,
  overrides: Partial<Answer> = {}
): Answer {
  return {
    id,
    session_id: 'session-1',
    lecture_slug: 'lecture-01',
    question_id: `question-${id}`,
    question_text: `Question ${id} about ${topics[topic].names[0].name}`,
    locale: 'en',
    topics: [topics[topic]],
    is_correct: isCorrect,
    is_skipped: false,
    has_translation_problem: false,
    answered_at: '2027-01-10T09:00:00Z',
    ...overrides,
  }
}

const second = {
  session_id: 'session-2',
  lecture_slug: 'lecture-02',
  answered_at: '2027-01-17T09:00:00Z',
}
const spanish = {
  locale: 'es',
  translation: {
    method: 'machine' as const,
    source_locale: 'en',
    source_question_text: 'RAG retrieves documents before it answers.',
  },
}

/** RAG 1 of 3 (needs review), prompting 3 of 3 (strong), training 1 answer (not enough) */
export const progress: Progress = {
  answers: [
    answer('1', 'rag', false),
    answer('2', 'rag', true),
    answer('3', 'prompting', true),
    answer('4', 'prompting', true),
    answer('5', 'rag', false, {
      ...second,
      ...spanish,
      question_text: 'RAG recupera documentos antes de responder.',
      source: { material_id: 'slides-02', page_number: 12 },
    }),
    answer('6', 'prompting', true, second),
    answer('7', 'training', true, second),
  ],
  topic_confidences: [{ topic_slug: 'rag', confidence: 'high' }],
}

export const emptyProgress: Progress = { answers: [], topic_confidences: [] }
