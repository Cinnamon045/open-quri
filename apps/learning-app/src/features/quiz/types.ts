import type { components } from '@quri/contracts/types'

export type QuizQuestionItem = components['schemas']['QuizQuestionItem']
export type QuizQuestionTranslation = components['schemas']['QuizQuestionTranslation']
export type QuizQuestionSource = components['schemas']['QuizQuestionSource']
export type QuestionReportReason = components['schemas']['QuizQuestionReportReason']
/** Rejects when the report was not saved. */
export type ReportQuestion = (questionId: string, reason: QuestionReportReason) => Promise<void>
