import type { HeroKind } from '../../domain/types'
import { HeroImg } from './Icon'
import { Pi } from './Pi'

/* "Tänd riket" (dec 2026): diagnosen kändes som ett prov på tomt papper —
   hjälten barnet just valt försvann och tjugo frågor kom på rad. Nu ligger
   riket i mörker, och hjälten går genom det med ljus omkring sig.

   VIKTIGT: ljuset följer antalet BESVARADE kluringar, aldrig om svaret var
   rätt. Diagnosen får inte avslöja rätt eller fel, och ett barn som svarar
   "vet inte" ska tända lika mycket som alla andra. */

const MAP = `${import.meta.env.BASE_URL}art/riket-v2.webp`

function Walker({ hero, size }: { hero?: HeroKind; size: number }) {
  return hero
    ? <HeroImg kind={hero} variant="figur" style={{ height: size, width: 'auto' }} />
    : <Pi mood="glad" size={size * 0.8} />
}

/** Remsan ovanför uppgiften. progress 0–1. */
export function DarkRealmStrip({ progress, hero, say }: { progress: number; hero?: HeroKind; say?: string }) {
  const at = 5 + progress * 90
  return (
    <div className="dark-realm" role="img" aria-label="Riket tänds bit för bit" style={{ backgroundImage: `url(${MAP})` }}>
      <span className="dark-realm__night" style={{ left: `${at}%` }} />
      <span className="dark-realm__walker" style={{ left: `${at}%` }}><Walker hero={hero} size={74} /></span>
      {/* På den sida där hjälten inte går, så att bubblan inte täcker den. */}
      {say && <span key={say} className={`dark-realm__say pop${at > 50 ? ' dark-realm__say--left' : ''}`} role="status">{say}</span>}
    </div>
  )
}

/** Pis berättelse före första kluringen: riket ligger i mörker. */
export function RealmDark({ hero }: { hero?: HeroKind }) {
  return (
    <div className="realm-lit realm-lit--dark" role="img" aria-label="Riket ligger i mörker">
      <img src={MAP} alt="" />
      <span className="realm-lit__night" />
      <span className="realm-lit__walker"><Walker hero={hero} size={150} /></span>
      <span className="realm-lit__pi"><Pi mood="glad" size={92} /></span>
    </div>
  )
}

/** Avslutningen: hela riket tänds på en gång. */
export function RealmLit({ hero }: { hero?: HeroKind }) {
  return (
    <div className="realm-lit" role="img" aria-label="Hela riket lyser">
      <img src={MAP} alt="" />
      <span className="realm-lit__night" />
      <span className="realm-lit__walker"><Walker hero={hero} size={150} /></span>
    </div>
  )
}
