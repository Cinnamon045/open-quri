import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { useLocaleStore } from '@/stores/localeStore'
import ReportQuestionButton from './ReportQuestionButton'

function renderButton({ isTranslated = true, onReport = vi.fn().mockResolvedValue(undefined) }) {
  render(<ReportQuestionButton questionId="q1" isTranslated={isTranslated} onReport={onReport} />)
  return onReport
}
const open = () => userEvent.click(screen.getByRole('button', { name: 'Report a problem' }))

describe('ReportQuestionButton', () => {
  beforeAll(() => useLocaleStore.setState({ locale: 'en' }))
  afterAll(() => useLocaleStore.setState({ locale: 'ja' }))

  it('sends the reason and then confirms it', async () => {
    const onReport = renderButton({})
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'The translation is wrong' }))
    expect(onReport).toHaveBeenCalledWith('q1', 'translation')
    expect(await screen.findByRole('status')).toHaveTextContent('Reported')
  })

  it('does not offer the translation as a reason for an original question', async () => {
    renderButton({ isTranslated: false })
    await open()
    expect(screen.queryByRole('button', { name: 'The translation is wrong' })).toBeNull()
  })

  it('says so when the report was not saved, and can be tried again', async () => {
    const onReport = renderButton({
      onReport: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined),
    })
    await open()
    const reason = () => screen.getByRole('button', { name: 'The question or its answer is wrong' })
    await userEvent.click(reason())
    expect(await screen.findByRole('alert')).toHaveTextContent('not sent')
    await userEvent.click(reason())
    expect(await screen.findByRole('status')).toBeInTheDocument()
    expect(onReport).toHaveBeenCalledTimes(2)
  })
})
