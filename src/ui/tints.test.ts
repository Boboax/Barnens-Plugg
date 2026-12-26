/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { mix, PALETTE, sheer } from './tints'

it('grundfärgerna är samma som i stilmallen', () => {
  const css = readFileSync('src/styles/global.css', 'utf8')
  for (const [name, hex] of Object.entries(PALETTE)) {
    if (name === 'white') continue
    expect(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6});`).exec(css)?.[1]?.toUpperCase(), name).toBe(hex)
  }
})

it('blandar som color-mix i sRGB', () => {
  expect(mix('primary', 100)).toBe('#4a56c6')
  expect(mix('primary', 0)).toBe('#ffffff')
  expect(mix('primary', 22)).toBe('#d7daf2')
  expect(mix('mint', 16, 'card')).toBe('#dae5d0')
  expect(sheer('primary', 14)).toBe('rgba(74, 86, 198, 0.14)')
})
