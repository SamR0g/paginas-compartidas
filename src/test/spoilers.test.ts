import { describe, expect, it } from 'vitest'
import { spoilerState } from '@/features/community/spoilers'

const post = { author_id: 'ana', book_id: 'b1', has_spoiler: false, spoiler_page: null as number | null }

describe('spoilerState', () => {
  it('las publicaciones propias nunca se ocultan', () => {
    expect(spoilerState({ ...post, has_spoiler: true, spoiler_page: 300 }, 'ana', undefined)).toEqual({ hidden: false })
  })
  it('oculta si el autor marcó spoilers', () => {
    expect(spoilerState({ ...post, has_spoiler: true }, 'luis', undefined)).toEqual({ hidden: true, reason: 'Contiene spoilers' })
  })
  it('advierte si vas antes de la página que menciona', () => {
    const state = spoilerState({ ...post, spoiler_page: 200 }, 'luis', { status: 'reading', current_page: 120 })
    expect(state).toEqual({ hidden: true, reason: 'Habla hasta la página 200; tú vas en la 120' })
  })
  it('sin empezar el libro cuenta como página 0', () => {
    expect(spoilerState({ ...post, spoiler_page: 10 }, 'luis', undefined).hidden).toBe(true)
  })
  it('muestra si ya llegaste a esa página o terminaste el libro', () => {
    expect(spoilerState({ ...post, spoiler_page: 200 }, 'luis', { status: 'reading', current_page: 200 }).hidden).toBe(false)
    expect(spoilerState({ ...post, spoiler_page: 200 }, 'luis', { status: 'read', current_page: 50 }).hidden).toBe(false)
  })
  it('sin página indicada ni marca no se oculta', () => {
    expect(spoilerState(post, 'luis', undefined).hidden).toBe(false)
  })
})
