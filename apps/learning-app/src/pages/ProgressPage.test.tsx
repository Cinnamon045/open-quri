import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { components } from '@quri/contracts/types'
import { progress } from '@/components/screen/progress/progress-screen.fixtures'
import { TestApiProvider } from '@/test/api-test-utils'
import { useLocaleStore } from '@/stores/localeStore'
import ProgressPage from './ProgressPage'

const mockGet = vi.fn()
const mockPut = vi.fn()

vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api')>()),
  api: {
    GET: (...args: unknown[]) => mockGet(...args),
    PUT: (...args: unknown[]) => mockPut(...args),
  },
}))

type Progress = components['schemas']['QuizProgressResponse']

const ok = (data: unknown) => ({
  data,
  response: new Response(null, { status: 200, headers: { 'Content-Length': '1' } }),
})

function renderPage({ quizDisabled = false } = {}) {
  let current: Progress = progress
  mockGet.mockImplementation((url: string) => {
    if (url.endsWith('/my-progress')) return Promise.resolve(ok(current))
    if (url.endsWith('/lectures')) {
      return Promise.resolve(ok([{ slug: 'lecture-02', title: 'AI Agents', title_locale: 'en' }]))
    }
    return Promise.resolve(ok({ title: 'AI Engineering', quiz_disabled: quizDisabled }))
  })
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TestApiProvider>
        <MemoryRouter initialEntries={['/courses/aie/progress']}>
          <Routes>
            <Route path="/courses/:courseSlug/progress" element={<ProgressPage />} />
            <Route path="/courses/:courseSlug" element={<p>course page</p>} />
            <Route
              path="/courses/:courseSlug/lectures/:lectureSlug"
              element={<p>lecture page</p>}
            />
          </Routes>
        </MemoryRouter>
      </TestApiProvider>
    </QueryClientProvider>
  )
  return { setProgress: (next: Progress) => (current = next) }
}

describe('ProgressPage', () => {
  beforeAll(() => useLocaleStore.setState({ locale: 'en' }))
  afterEach(() => vi.clearAllMocks())
  afterAll(() => useLocaleStore.setState({ locale: 'ja' }))

  it('opens the lecture of the next step', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Open lecture' }))
    expect(await screen.findByText('lecture page')).toBeInTheDocument()
  })

  it('saves confidence and shows the saved value', async () => {
    const { setProgress } = renderPage()
    mockPut.mockImplementation(() => {
      setProgress({ ...progress, topic_confidences: [{ topic_slug: 'rag', confidence: 'low' }] })
      return Promise.resolve({ response: new Response(null, { status: 204 }) })
    })
    const card = within(
      (await screen.findByRole('heading', { name: 'Retrieval (RAG)' })).closest('article')!
    )
    await userEvent.click(card.getByRole('button', { name: 'Not confident' }))

    expect(mockPut).toHaveBeenCalledWith(
      '/v1/courses/{course_slug}/topics/{topic_slug}/my-confidence',
      expect.objectContaining({
        params: { path: { course_slug: 'aie', topic_slug: 'rag' } },
        body: { confidence: 'low' },
      })
    )
    await vi.waitFor(() =>
      expect(card.getByRole('button', { name: 'Not confident' })).toHaveAttribute(
        'aria-pressed',
        'true'
      )
    )
  })

  it('says so when a change could not be saved', async () => {
    renderPage()
    mockPut.mockResolvedValue({
      error: { detail: 'error' },
      response: new Response(null, { status: 500 }),
    })
    const [first] = await screen.findAllByRole('button', { name: 'Somewhat' })
    await userEvent.click(first)
    expect(await screen.findByRole('dialog', { name: 'Could not save' })).toBeInTheDocument()
  })

  it('goes back to the course when quizzes are turned off', async () => {
    renderPage({ quizDisabled: true })
    expect(await screen.findByText('course page')).toBeInTheDocument()
  })
})
