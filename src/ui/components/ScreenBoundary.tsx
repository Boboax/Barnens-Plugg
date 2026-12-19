import { Component, type ReactNode } from 'react'

/* ============================================================
   Skyddsnät runt varje skärm (dec 2026).

   Utan det gav ETT oväntat fel i en vy en helt vit app — t.ex. när
   föräldravyn läste ett svar för ett moment som bara fanns i en nyare
   appversion på en annan platta. Nu visas en lugn sida med vägen
   tillbaka, och resten av appen fortsätter fungera.

   Barnens framsteg berörs inte: de sparas av storen, inte av skärmen.
   ============================================================ */

interface Props { children: ReactNode; onStart(): void }

export class ScreenBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <div style={{
        minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
        background: 'linear-gradient(180deg, #FBF4E2, #F0E6CD)', color: '#35302E',
      }}>
        <div data-testid="skarmfel" style={{ maxWidth: 440, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Hoppsan — den här sidan krånglade</h2>
          <p style={{ margin: 0, fontWeight: 700, lineHeight: 1.5 }}>
            Inget är borta: allt du har gjort är sparat. Gå tillbaka till start och prova igen.
            Händer det flera gånger kan appen behöva uppdateras (Föräldraläge → Säkerhet).
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => { this.setState({ failed: false }); this.props.onStart() }}>Till start</button>
            <button className="btn btn-quiet" onClick={() => window.location.reload()}>Ladda om appen</button>
          </div>
        </div>
      </div>
    )
  }
}
