import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import MachineTranslationNote from './MachineTranslationNote'

const translation = {
  method: 'machine' as const,
  source_locale: 'en',
  source_question_text: 'Original question',
}

describe('MachineTranslationNote', () => {
  it('labels the text as machine translated and keeps the original hidden at first', () => {
    render(<MachineTranslationNote translation={translation} />)

    expect(screen.getByText('機械翻訳')).toBeInTheDocument()
    expect(screen.queryByText('Original question')).not.toBeInTheDocument()
  })

  it('shows and hides the original, marked with its own language', () => {
    render(<MachineTranslationNote translation={translation} />)

    fireEvent.click(screen.getByRole('button', { name: '原文を表示（English）' }))
    expect(screen.getByText('Original question')).toHaveAttribute('lang', 'en')

    fireEvent.click(screen.getByRole('button', { name: '原文を隠す' }))
    expect(screen.queryByText('Original question')).not.toBeInTheDocument()
  })
})
