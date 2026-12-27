import locales from '@quri/contracts/locales'

/** Languages a quiz can be taken in. A language needs no interface dictionary to be offered here. */
export const QUIZ_LANGUAGES = locales

/** A language's name in that language, or its code when the locale master does not have it. */
export function getLanguageName(code: string): string {
  return locales.find((entry) => entry.code === code)?.local_label ?? code
}

/** Questions of unknown language are not counted: their language must not be guessed. */
export function hasQuestionInOtherLanguage(
  questions: ReadonlyArray<{ locale?: string }>,
  quizLocale: string
): boolean {
  return questions.some(({ locale }) => locale !== undefined && locale !== quizLocale)
}
