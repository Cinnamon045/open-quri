import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { buildLearnerModel } from '@/features/progress'
import { useLocaleStore } from '@/stores/localeStore'
import { emptyProgress, lectures, progress } from './progress-screen.fixtures'
import { ProgressScreen, type ProgressScreenProps } from './progress-screen'

function renderScreen(overrides: Partial<ProgressScreenProps> = {}) {
  const props: ProgressScreenProps = {
    courseTitle: 'AI Engineering',
    model: buildLearnerModel(progress),
    lectures,
    onBack: vi.fn(),
    onOpenLecture: vi.fn(),
    onOpenSource: vi.fn(),
    onOpenResult: vi.fn(),
    onConfidenceChange: vi.fn(),
    onTranslationProblemChange: vi.fn(),
    ...overrides,
  }
  render(<ProgressScreen {...props} />)
  return props
}

const topicCard = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article') as HTMLElement)

describe('ProgressScreen', () => {
  beforeEach(() => useLocaleStore.setState({ locale: 'en' }))
  afterEach(() => useLocaleStore.setState({ locale: 'ja' }))

  it('explains how to start when there are no answers, without any score', () => {
    renderScreen({ model: buildLearnerModel(emptyProgress) })
    expect(screen.getByText('No quiz results yet')).toBeInTheDocument()
    expect(screen.getAllByText('No quiz taken yet')).toHaveLength(3)
    expect(screen.queryByText(/%/)).not.toBeInTheDocument()
  })

  it('shows a result in words and numbers, and no percentage below the minimum', () => {
    renderScreen()
    const rag = topicCard('Retrieval (RAG)')
    expect(rag.getByText('Needs review')).toBeInTheDocument()
    expect(rag.getByText('33%')).toBeInTheDocument()

    const training = topicCard('Training')
    expect(training.getByText('Not enough data yet: 1 of 3 questions answered')).toBeInTheDocument()
    expect(training.queryByText(/%/)).not.toBeInTheDocument()
  })

  it('recommends the lowest topic with its reason and opens the page to read', async () => {
    const { onOpenSource } = renderScreen()
    const next = within(screen.getByRole('region', { name: 'Next step' }))
    expect(next.getByText(/lowest result: 1 of 3 questions correct/)).toBeInTheDocument()

    await userEvent.click(next.getByRole('button', { name: 'Open page 12' }))
    expect(onOpenSource).toHaveBeenCalledWith({ material_id: 'slides-02', page_number: 12 })
  })

  it('opens the lecture when the page is unknown', async () => {
    const answers = progress.answers.map((answer) => ({ ...answer, source: undefined }))
    const { onOpenLecture } = renderScreen({ model: buildLearnerModel({ ...progress, answers }) })
    await userEvent.click(screen.getByRole('button', { name: 'Open lecture' }))
    expect(onOpenLecture).toHaveBeenCalledWith('lecture-02')
  })

  it('shows the answers behind a result and reports a translation problem', async () => {
    const { onTranslationProblemChange } = renderScreen()
    const rag = topicCard('Retrieval (RAG)')
    await userEvent.click(rag.getByRole('button', { name: 'Show the answers behind this (3)' }))

    expect(rag.getByText('RAG recupera documentos antes de responder.')).toHaveAttribute(
      'lang',
      'es'
    )
    expect(rag.getByText('Jan 17, 2027')).toBeInTheDocument()
    // Only the translated mistake can be blamed on the translation
    await userEvent.click(
      rag.getByRole('button', { name: 'I got this wrong because of the translation' })
    )
    expect(onTranslationProblemChange).toHaveBeenCalledWith('5', true)
  })

  it('shows a flagged answer as not counted and lets the learner count it again', async () => {
    const answers = progress.answers.map((answer) =>
      answer.id === '5' ? { ...answer, has_translation_problem: true } : answer
    )
    const { onTranslationProblemChange } = renderScreen({
      model: buildLearnerModel({ ...progress, answers }),
    })
    const rag = topicCard('Retrieval (RAG)')
    expect(rag.getByText('Not enough data yet: 2 of 3 questions answered')).toBeInTheDocument()

    await userEvent.click(rag.getByRole('button', { name: /Show the answers/ }))
    expect(rag.getByText('Not counted: translation problem')).toBeInTheDocument()
    await userEvent.click(rag.getByRole('button', { name: 'Count this answer again' }))
    expect(onTranslationProblemChange).toHaveBeenCalledWith('5', false)
  })

  it('compares confidence with the result and records a new choice', async () => {
    const { onConfidenceChange } = renderScreen()
    const rag = topicCard('Retrieval (RAG)')
    expect(rag.getByRole('button', { name: 'Confident' })).toHaveAttribute('aria-pressed', 'true')
    expect(rag.getByText(/your answers suggest reviewing this topic/)).toBeInTheDocument()

    await userEvent.click(rag.getByRole('button', { name: 'Not confident' }))
    expect(onConfidenceChange).toHaveBeenCalledWith('rag', 'low')
  })

  it('opens the result of a past quiz, newest first', async () => {
    const { onOpenResult } = renderScreen()
    await userEvent.click(screen.getAllByRole('button', { name: 'View result' })[0])
    expect(onOpenResult).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: 'session-2', lectureSlug: 'lecture-02' })
    )
  })

  it('counts answers in another quiz language, whatever the display language', () => {
    useLocaleStore.setState({ locale: 'ar' })
    renderScreen()
    expect(screen.getByRole('heading', { name: 'تقدّمي' })).toBeInTheDocument()
    expect(topicCard('Retrieval (RAG)').getByText('33%')).toBeInTheDocument()
  })
})
