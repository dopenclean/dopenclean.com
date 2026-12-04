import { KdsDesk } from './kds-desk'
import { projectCatalog } from './project-catalog'
import { Storefront } from './kds-storefront'
import './kds.css'

export const deskLogo = import.meta.env.BASE_URL + 'projects/KDS_Desk.png'
export type KdsView = 'storefront' | 'desk'
const options = [
  ['storefront', '3D Front-End', projectCatalog[1].logo],
  ['desk', 'Order Management System', deskLogo],
] as const

export function KdsSplit({view, onSelect}: {view: KdsView | null; onSelect: (view: KdsView) => void}) {
  if (view === 'storefront') return <Storefront/>
  if (view === 'desk') return <KdsDesk/>
  return <section className="kds-split" aria-label="KDS projects">
    <h1 tabIndex={-1} className="kds-title">KDS</h1>
    <div className="kds-pair">{options.map(([id,label,logo]) =>
      <button type="button" data-kds-choice={id} key={id} onClick={() => onSelect(id)}>
        <img src={logo} alt="" draggable={false}/><span>{label}</span>
      </button>)}</div>
  </section>
}
