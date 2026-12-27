import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import QuizStartScreen from './quiz-start-screen'

describe('QuizStartScreen', () => {
  const defaultProps = {
    questionCount: 10,
    lectureTitle: '第2回 Transformer アーキテクチャ',
    quizLocale: 'ja',
    languageStatus: 'ready' as const,
    onQuizLocaleChange: vi.fn(),
    onStart: vi.fn(),
    onBack: vi.fn(),
  }

  it('「理解度チェック」タイトルを表示する', () => {
    render(<QuizStartScreen {...defaultProps} />)

    expect(screen.getByText('理解度チェック')).toBeInTheDocument()
  })

  it('講義名サブタイトルを表示する', () => {
    render(<QuizStartScreen {...defaultProps} />)

    expect(screen.getByText('第2回 Transformer アーキテクチャ')).toBeInTheDocument()
  })

  it('出題数を表示する', () => {
    render(<QuizStartScreen {...defaultProps} />)

    expect(screen.getByText(/全10問/)).toBeInTheDocument()
  })

  it('「前の問題には戻れません」ルールを表示する', () => {
    render(<QuizStartScreen {...defaultProps} />)

    expect(screen.getByText('前の問題には戻れません')).toBeInTheDocument()
  })

  it('理解度を確認できる説明と宿題・修了要件に影響しない旨を表示する', () => {
    render(<QuizStartScreen {...defaultProps} />)

    expect(
      screen.getByText(
        '講義に関連する問題が出題されます。ご自身の理解を深めるためにお役立てください。'
      )
    ).toBeInTheDocument()
    expect(screen.getByText('実施状況やスコアは修了要件には影響しません')).toBeInTheDocument()
  })

  it('「チェックを開始」ボタンをクリックすると onStart が呼ばれる', () => {
    const onStart = vi.fn()
    render(<QuizStartScreen {...defaultProps} onStart={onStart} />)

    fireEvent.click(screen.getByRole('button', { name: 'チェックを開始' }))

    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('「戻る」ボタンをクリックすると onBack が呼ばれる', () => {
    const onBack = vi.fn()
    render(<QuizStartScreen {...defaultProps} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: '戻る' }))

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('reports the chosen quiz language', () => {
    const onQuizLocaleChange = vi.fn()
    render(<QuizStartScreen {...defaultProps} onQuizLocaleChange={onQuizLocaleChange} />)

    fireEvent.change(screen.getByLabelText('出題言語'), { target: { value: 'zh' } })

    expect(onQuizLocaleChange).toHaveBeenCalledWith('zh')
  })

  it('cannot start while the questions for the new language are loading', () => {
    render(<QuizStartScreen {...defaultProps} languageStatus="loading" />)

    expect(screen.getByRole('button', { name: 'チェックを開始' })).toBeDisabled()
  })

  it('says so when some questions are not available in the chosen language', () => {
    render(<QuizStartScreen {...defaultProps} quizLocale="zh" languageStatus="partial" />)

    expect(screen.getByRole('status')).toHaveTextContent('简体中文版がない問題があります')
    expect(screen.getByRole('button', { name: 'チェックを開始' })).toBeEnabled()
  })

  it('異なる出題数を表示できる', () => {
    render(<QuizStartScreen {...defaultProps} questionCount={5} />)

    expect(screen.getByText(/全5問/)).toBeInTheDocument()
  })
})
