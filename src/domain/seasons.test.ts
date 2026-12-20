import { describe, expect, it } from 'vitest'
import { campSeason, firstAdvent, snowmanLayers, SNOWMAN_START } from './seasons'

describe('lägrets årskalender', () => {
  it('första advent följer söndagen före juldagen', () => {
    expect(firstAdvent(2026)).toBe('2026-11-29')
    expect(firstAdvent(2027)).toBe('2027-11-28')
    // Juldagen en söndag (2022): fjärde advent är 18 december, inte 25.
    expect(firstAdvent(2022)).toBe('2022-11-27')
    // Sent år (2023): första advent 3 december.
    expect(firstAdvent(2023)).toBe('2023-12-03')
  })

  it('adventsljusen tänds söndag för söndag och står kvar julen ut', () => {
    expect(campSeason('2026-12-01').advent).toBe(1)
    expect(campSeason('2026-12-05').advent).toBe(1)
    expect(campSeason('2026-12-06').advent).toBe(2)
    expect(campSeason('2026-12-13').advent).toBe(3)
    expect(campSeason('2026-12-19').advent).toBe(3)
    expect(campSeason('2026-12-20').advent).toBe(4)
    expect(campSeason('2026-12-30').advent).toBe(4)
    // 2023: 1–2 december ligger före första advent — ingen stake än.
    expect(campSeason('2023-12-02').advent).toBe(0)
    expect(campSeason('2023-12-03').advent).toBe(1)
    expect(campSeason('2026-12-31').advent).toBe(0)
  })

  it('julen varar 1–30 december, vintern december–februari', () => {
    expect(campSeason('2026-11-30')).toMatchObject({ background: 'summer', winter: false, christmas: false })
    expect(campSeason('2026-12-01')).toMatchObject({ background: 'christmas', winter: true, christmas: true, gifts: 1 })
    expect(campSeason('2026-12-23')).toMatchObject({ christmas: true, gifts: 2 })
    expect(campSeason('2026-12-24')).toMatchObject({ christmas: true, gifts: 3 })
    expect(campSeason('2026-12-26')).toMatchObject({ christmas: true, gifts: 3 })
    expect(campSeason('2026-12-31')).toMatchObject({ background: 'winter', christmas: false, newYear: true, gifts: 0 })
    expect(campSeason('2027-01-02').newYear).toBe(true)
    expect(campSeason('2027-01-03')).toMatchObject({ background: 'winter', newYear: false })
    expect(campSeason('2027-02-28').winter).toBe(true)
    expect(campSeason('2027-03-01')).toMatchObject({ background: 'summer', winter: false })
  })

  it('lucia är bara 13 december', () => {
    expect(campSeason('2026-12-13')).toMatchObject({ lucia: true, gifts: 2 })
    expect(campSeason('2026-12-12').lucia).toBe(false)
    expect(campSeason('2026-12-14').lucia).toBe(false)
  })

  it('snögubben byggs lager för lager och får sina val först när den är klar', () => {
    expect(snowmanLayers(SNOWMAN_START)).toEqual([])
    expect(snowmanLayers({ ...SNOWMAN_START, step: 2 })).toEqual(['snowman-base', 'snowman-torso'])
    expect(snowmanLayers({ ...SNOWMAN_START, step: 3 })).toEqual(['snowman-base', 'snowman-torso', 'snowman-head', 'snowman-red', 'snowman-hat', 'snowman-carrot'])
    expect(snowmanLayers({ step: 3, scarf: 1, hat: 1, nose: 1 })).toEqual(['snowman-base', 'snowman-torso', 'snowman-head', 'snowman-green', 'snowman-beanie', 'snowman-rednose'])
  })
})
