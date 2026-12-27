import { describe, expect, it } from 'vitest'
import { materialPageUrl, parsePageParam } from './materialPageUrl'

describe('materialPageUrl', () => {
  it('points at the page and can be read back', () => {
    const url = materialPageUrl('ml', { material_id: 'slides', page_number: 12 })
    expect(url).toBe('/courses/ml/materials/slides?page=12')
    expect(parsePageParam(new URLSearchParams(url.split('?')[1]).get('page'))).toBe(12)
  })

  it.each([null, '', '0', '-1', '2.5', 'abc'])('ignores %j', (value) => {
    expect(parsePageParam(value)).toBeUndefined()
  })
})
