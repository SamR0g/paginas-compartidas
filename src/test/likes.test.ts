import { describe, expect, it } from 'vitest'
import { likesSentence } from '@/features/community/components/LikesSummary'

const l = (id: string, name: string) => ({ created_at: '2026-12-25T00:00:00Z', user: { id, full_name: name, username: id, avatar_path: null } })

describe('frase de me gusta', () => {
  it('solo tú', () => expect(likesSentence([l('me', 'Hugo R')], 1, 'me', true)).toBe('Te gusta'))
  it('una persona', () => expect(likesSentence([l('s', 'Sofía H')], 1, 'me', false)).toBe('A Sofía le gusta'))
  it('dos personas', () => expect(likesSentence([l('s', 'Sofía H'), l('e', 'Emi C')], 2, 'me', false)).toBe('A Sofía y Emi les gusta'))
  it('tú y más', () =>
    expect(likesSentence([l('me', 'Hugo'), l('s', 'Sofía H'), l('e', 'Emi'), l('m', 'Mari')], 4, 'me', true)).toBe('A ti, Sofía y 2 más les gusta'))
  it('varias sin ti', () =>
    expect(likesSentence([l('s', 'Sofía'), l('e', 'Emi'), l('m', 'Mari')], 3, 'me', false)).toBe('A Sofía, Emi y 1 más les gusta'))
})
