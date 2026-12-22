/// <reference types="node" />
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { earnedMapChanges, isPaintedOnMap, MAP_CHANGES, MAP_SIZE, newMapChanges } from './map-changes'
import { WORLDS } from './worlds'
import { giftById } from './world-gifts'

const ids = (list: { id: string }[]): string[] => list.map((c) => c.id)

describe('riket förändras (Tillägg 13)', () => {
  it('inget syns förrän barnet hittat gåvan eller besegrat bossen', () => {
    expect(earnedMapChanges({})).toEqual([])
    expect(ids(earnedMapChanges({ worldGifts: ['dalen-blomfro'] }))).toEqual(['dalen-blommor'])
    expect(ids(earnedMapChanges({ conqueredWorlds: ['brakberget'] }))).toEqual(['brak-bjorn'])
  })
  it('en värld som erövrades innan relikerna fanns ger också bron', () => {
    expect(ids(earnedMapChanges({ conqueredWorlds: ['talens-dal'] }))).toEqual(['dalen-bro'])
  })
  it('Pi pekar bara ut det som inte redan visats, men bilden ligger kvar', () => {
    const child = { worldGifts: ['dalen-blomfro', 'dalen-sigill'], seenMapChanges: ['dalen-blommor'] }
    expect(ids(newMapChanges(child))).toEqual(['dalen-bro'])
    expect(earnedMapChanges(child)).toHaveLength(2)
  })
  it('alla världar har både en gåva och en boss på kartan, så inga runda märken behövs', () => {
    for (const w of WORLDS) expect(MAP_CHANGES.filter((c) => c.worldId === w.id), w.id).toHaveLength(2)
  })
  it('varje förändring hör till en gåva i samma värld, har en bild och ryms på kartan', () => {
    for (const c of MAP_CHANGES) {
      expect(giftById(c.giftId)?.worldId, c.id).toBe(c.worldId)
      expect(isPaintedOnMap(c.giftId)).toBe(true)
      expect(existsSync(fileURLToPath(new URL(`../../public/art/${c.art}.webp`, import.meta.url))), c.art).toBe(true)
      expect(c.box.x + c.box.w).toBeLessThanOrEqual(MAP_SIZE.w)
      expect(c.box.y + c.box.h).toBeLessThanOrEqual(MAP_SIZE.h)
    }
  })
})
