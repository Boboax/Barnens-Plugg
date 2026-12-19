import { describe, expect, it } from 'vitest'
import { PROFILE_SCHEMA_VERSION } from '../domain/types'
import { parseBackup } from './backup'
import { mergeHouseholds } from './sync'

/* Granskningen dec 2026: trasiga och främmande kopior ska ge ett begripligt
   svenskt besked — aldrig en krasch eller tyst förstörd data. */
describe('läs in kopia: trasiga filer', () => {
  it('skräp, null och fel form avvisas med svensk text', () => {
    for (const text of ['inte json', 'null', '42', '{"barn":[]}']) {
      expect(() => parseBackup(text)).toThrow(/Filen/)
    }
  })

  it('en kopia från en nyare appversion läses inte in', () => {
    expect(() => parseBackup(JSON.stringify({ schemaVersion: PROFILE_SCHEMA_VERSION + 1, children: [] }))).toThrow(/nyare version/)
  })

  it('ett barn utan svarslista repareras i stället för att krascha synken', () => {
    const h = parseBackup(JSON.stringify({ schemaVersion: 1, children: [{ id: 'a', name: 'Test', skills: {}, schoolYear: '2', diagnosis: { done: false, probes: [] }, createdAt: '2026-01-01' }] }))
    expect(h.children[0].answers).toEqual([])
    expect(() => mergeHouseholds(h, h)).not.toThrow()
  })
})
