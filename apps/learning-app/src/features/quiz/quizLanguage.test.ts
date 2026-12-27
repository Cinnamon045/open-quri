import { describe, it, expect } from 'vitest'
import { QUIZ_LANGUAGES, hasQuestionInOtherLanguage, getLanguageName } from './quizLanguage'

describe('quiz languages', () => {
  it('offers languages that have no interface dictionary, such as Chinese', () => {
    const codes = QUIZ_LANGUAGES.map((language) => language.code)
    expect(codes).toEqual(expect.arrayContaining(['en', 'ja', 'ar', 'hi', 'zh']))
  })

  it('names a language in that language and falls back to its code', () => {
    expect(getLanguageName('zh')).toBe('简体中文')
    expect(getLanguageName('xx')).toBe('xx')
  })

  it('detects a question returned in another language', () => {
    expect(hasQuestionInOtherLanguage([{ locale: 'zh' }, { locale: 'en' }], 'zh')).toBe(true)
    expect(hasQuestionInOtherLanguage([{ locale: 'zh' }], 'zh')).toBe(false)
  })

  it('does not guess when the language of a question is unknown', () => {
    expect(hasQuestionInOtherLanguage([{}], 'zh')).toBe(false)
  })
})
