import { describe, expect, it } from 'vitest'
import { deviceName, installTarget, isPhoneScreen } from './platform'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'

describe('installTarget — rätt steg till rätt enhet', () => {
  it('skiljer iPad (utger sig för att vara Mac) från en riktig Mac', () => {
    expect(installTarget(`${MAC} Version/18.0 Safari/605.1.15`, 5)).toBe('ios-safari')
    expect(installTarget(`${MAC} Version/18.0 Safari/605.1.15`, 0)).toBe('dator')
  })
  it('känner igen webbvyer och andra webbläsare på iPhone', () => {
    expect(installTarget(`${IPHONE} Version/18.0 Mobile/15E148 Safari/604.1`, 5)).toBe('ios-safari')
    expect(installTarget(`${IPHONE} Mobile/15E148 [FBAN/FBIOS]`, 5)).toBe('ios-annan')
    expect(installTarget(`${IPHONE} Mobile/15E148`, 5)).toBe('ios-annan')
    expect(installTarget(`${IPHONE} CriOS/130.0 Mobile/15E148 Safari/604.1`, 5)).toBe('ios-annan')
  })
  it('Android', () => {
    expect(installTarget('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130 Safari/537.36', 5)).toBe('android')
  })
})

it('deviceName ger enhetstyp utan att avslöja mer', () => {
  expect(deviceName(`${MAC} Version/18.0 Safari/605.1.15`, 5)).toBe('iPad')
  expect(deviceName(`${MAC} Version/18.0 Safari/605.1.15`, 0)).toBe('dator')
  expect(deviceName(`${IPHONE} Version/18.0 Safari/604.1`, 5)).toBe('iPhone')
})

it('isPhoneScreen: telefoner men inte iPad mini, oavsett hur enheten hålls', () => {
  expect(isPhoneScreen(430, 932)).toBe(true)
  expect(isPhoneScreen(932, 430)).toBe(true)
  expect(isPhoneScreen(744, 1133)).toBe(false)
})
