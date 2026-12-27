import type { components } from '@quri/contracts/types'

/** Address of the page a quiz question was made from. MaterialPage reads `page`. */
export function materialPageUrl(
  courseSlug: string,
  { material_id, page_number }: components['schemas']['QuizQuestionSource']
): string {
  return `/courses/${courseSlug}/materials/${material_id}?page=${page_number}`
}

/** Returns undefined for anything that is not a page number, because the address can be edited. */
export function parsePageParam(value: string | null): number | undefined {
  return value !== null && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : undefined
}
