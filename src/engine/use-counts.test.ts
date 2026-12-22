import { describe, expect, it } from 'vitest'
import type { ChildProfile } from '../domain/types'
import { countUse, mergeUseCounts, pruneUseCounts } from './use-counts'

describe('räknare för hur appen används', () => {
  it('räknar per dag och händelse och rör inget annat', () => {
    const child = { id: 'x', answers: [] } as unknown as ChildProfile
    const next = countUse(countUse(countUse(child, 'passBorjat', '2026-12-22'), 'passBorjat', '2026-12-22'), 'passKlart', '2026-12-23')
    expect(next).toEqual({ ...child, useCounts: { '2026-12-22': { passBorjat: 2 }, '2026-12-23': { passKlart: 1 } } })
  })

  it('synken tar det största talet och ger samma objekt när inget är nytt', () => {
    const a = { '2026-12-22': { passBorjat: 2, lagerBesok: 1 } }
    expect(mergeUseCounts(a, { '2026-12-22': { passBorjat: 1 } })).toBe(a)
    expect(mergeUseCounts(a, undefined)).toBe(a)
    expect(mergeUseCounts(a, { '2026-12-22': { passKlart: 1, passBorjat: 3 }, '2026-12-21': { bossVisad: 1 } })).toEqual({
      '2026-12-22': { passBorjat: 3, lagerBesok: 1, passKlart: 1 }, '2026-12-21': { bossVisad: 1 },
    })
  })

  it('gallrar gamla dagar och tål trasiga filer', () => {
    const now = '2026-12-22T10:00:00Z'
    expect(pruneUseCounts({ '2026-10-01': { passKlart: 1 }, '2026-12-20': { passKlart: 1 } }, now)).toEqual({ '2026-12-20': { passKlart: 1 } })
    expect(pruneUseCounts({ '2026-12-20': null } as never, now)).toEqual({})
    expect(pruneUseCounts(undefined, now)).toBeUndefined()
  })
})
