import type { SchoolYear } from './types'

/**
 * Årsväktarna — Expeditionsmodellens hårda grind mellan årskurserna
 * (beslutad med föräldern, juli 2026). Läroplanen är en spiral: varje läsår
 * besöker flera världar. Därför är det ÅRET, inte världen, som bossas:
 * när alla moment i en årskurs är behärskade vaknar årets väktare, och
 * nästa årskurs öppnas först när väktaren är besegrad.
 *
 * Världsbossarna finns kvar som TROFÉSTRIDER (när en hel värld är klar,
 * oavsett år) — så ett återbesök i en värld aldrig betyder samma boss igen.
 *
 * Som alla prov: ingen klocka, sköldarna är väktarens, fel straffas aldrig,
 * obegränsade omförsök.
 */
export interface YearGuardian {
  year: SchoolYear
  name: string
  /** Kort epitet till striden ("vaktar talens gryning"). */
  title: string
  /** Målad figur: public/art/boss/<art>.webp, och <art>-bugar när striden är
      vunnen (Tillägg 16). */
  art: string
  taunt: string
  defeatLine: string
  /** Grundton (HSL-hue) för arenans ljus — varje år har sin färg. */
  hue: number
  /** Målad arena (public/art/arena) som passar väktarens plats. */
  arena: string
}

export const YEAR_GUARDIANS: Record<SchoolYear, YearGuardian> = {
  F: {
    year: 'F', name: 'Gryningsvakten', title: 'vaktar talens gryning', art: 'gryningsvakten', hue: 45, arena: 'formernas-berg',
    taunt: 'Stopp, lilla vandrare! Visa att du känner talens allra första hemligheter.',
    defeatLine: 'Du kan räkna som morgonens första ljus … porten är din. Vandra vidare!',
  },
  '1': {
    year: '1', name: 'Stigvakten', title: 'vaktar ettans stig', art: 'stigvakten', hue: 130, arena: 'multiplikationsskogen',
    taunt: 'Denna stig är bara för den som kan plus och minus. Bevisa dig!',
    defeatLine: 'Stigen ligger öppen — du räknade dig hela vägen förbi mig.',
  },
  '2': {
    year: '2', name: 'Brovakten', title: 'vaktar tvåans bro', art: 'brovakten', hue: 205, arena: 'talens-dal',
    taunt: 'Ingen korsar min bro utan att kunna tiotal, gånger och klockan. Visa vad du kan!',
    defeatLine: 'Bron är din, unga mästare. På andra sidan väntar trean!',
  },
  '3': {
    year: '3', name: 'Portvakten', title: 'vaktar treans port', art: 'portvakten', hue: 275, arena: 'monsterskogen',
    taunt: 'Bakom min port väntar de stora talen. Bara den som behärskar trean går igenom!',
    defeatLine: 'Porten gnisslar upp … du har förtjänat varje steg. In med dig!',
  },
  '4': {
    year: '4', name: 'Tornvakten', title: 'vaktar fyrans torn', art: 'tornvakten', hue: 18, arena: 'brakberget',
    taunt: 'Från mitt torn ser jag alla som räknar fel. Dig ska jag granska noga!',
    defeatLine: 'Från tornets topp ser jag det nu: du är redo för femman.',
  },
  '5': {
    year: '5', name: 'Stjärnvakten', title: 'vaktar femmans stjärnvalv', art: 'stjarnvakten', hue: 235, arena: 'sambandsgrottan',
    taunt: 'Stjärnorna räknar med decimaler och procent. Kan du följa deras banor?',
    defeatLine: 'Stjärnorna lyser för dig — vägen mot sexan är utstakad.',
  },
  '6': {
    year: '6', name: 'Kronvakten', title: 'vaktar rikets krona', art: 'kronvakten', hue: 48, arena: 'diagramoarna',
    taunt: 'Jag är den siste väktaren. Besegra mig, och Matterikets krona är din!',
    defeatLine: 'Riket har en ny mästare. Kronan är din — du har erövrat hela Matteriket!',
  },
}

export const guardianForYear = (year: SchoolYear): YearGuardian => YEAR_GUARDIANS[year]

/** Barnvänligt årsnamn: "förskoleklassen" / "årskurs 2". */
export const yearLabel = (year: SchoolYear): string =>
  year === 'F' ? 'förskoleklassen' : `årskurs ${year}`
