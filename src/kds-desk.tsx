import { useLayoutEffect, useRef, useState } from 'react'
import { FiColumns, FiFileText, FiGrid, FiList, FiUsers } from 'react-icons/fi'
import { deskGrip, drawKdsBody } from './kds-body'

import board from './kds-desk-board.svg?no-inline'
import './kds-desk.css'

const asset = (file: string) => import.meta.env.BASE_URL + 'projects/kds-desk/' + file + '.webp'
const languages = [
  ['TypeScript', 83.4, '#659aff'], ['PLpgSQL', 12.8, '#51bfb3'],
  ['CSS', 2.3, '#bea0fc'], ['Other', 1.5, '#f1cb87'],
] as const

const exhibits = [
  { id:'orders', title:'Order board', file:'orders', icon:FiColumns,
    alt:'The desktop queue groups orders into Preorder, Arrived and Done and shows progress for each customer.' },
  { id:'voucher', title:'Vouchers', file:'receipt', icon:FiFileText,
    alt:'A KDS receipt showing the total, deposit and remaining balance.' },
  { id:'items', title:'Item catalog', file:'items', icon:FiGrid,
    alt:'The catalog shows a cobalt running shoe, a canvas tote, a mint tumbler and an apricot cardigan with their product codes.' },
  { id:'detail', title:'Inside an order', file:'order-detail', icon:FiList,
    alt:'Order 1042 for Mina Han shows one shipped tote and one running shoe that has arrived.' },
  { id:'customers', title:'Customer directory', file:'phone-customer', icon:FiUsers,
    alt:'A customer record in the KDS Desk mobile app with contact details and the ordering channel.' },
]

export function prepareDesk() {
  const files = [board,...exhibits.map(({file}) => asset(file))]
  return Promise.allSettled([
    ...files.map(file => { const image = new Image(); image.src = file; return image.decode() }),
    document.fonts.load('400 1em "KDS General Sans"'), document.fonts.load('500 1em "KDS General Sans"'),
  ])
}

export function KdsDesk() {
  const scene = useRef<HTMLElement>(null)
  const perch = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const photo = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const closing = useRef(false)
  const [selected, select] = useState<typeof exhibits[number] | null>(null)
  useLayoutEffect(() => {
    const desk = scene.current!.closest<HTMLElement>('.project-desk')!
    const guide = desk.querySelector<HTMLElement>('.project-guide')!
    const actor = drawKdsBody(guide.querySelector('svg')!)
    actor.pose(0,0,0,0,0)
    actor.hold(deskGrip,4,1)
    actor.wand.setAttribute('transform','rotate(0)')
    function position() {
      if (!perch.current) return
      const origin = desk.getBoundingClientRect()
      const slot = perch.current.getBoundingClientRect()
      desk.style.setProperty('--oms-x', (slot.left-origin.left+slot.width/2)+'px')
      desk.style.setProperty('--oms-y', (slot.top-origin.top+slot.height*.62-16)+'px')
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(desk)
    observer.observe(perch.current!)
    return () => { observer.disconnect(); guide.removeAttribute('data-action-body') }
  }, [])
  function moveImage(reverse: boolean) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = trigger.current!.getBoundingClientRect()
    const b = photo.current!.getBoundingClientRect()
    const x = a.left + a.width/2 - b.left - b.width/2
    const y = a.top + a.height/2 - b.top - b.height/2
    return photo.current!.animate([{transform:`translate(${x}px,${y}px) scale(${Math.min(a.width/b.width,a.height/b.height)})`},{transform:'none'}],
      {duration:reverse?215:335, easing:'cubic-bezier(.2,.75,.22,1)', direction:reverse?'reverse':'normal', fill:'both'})
  }
  useLayoutEffect(() => {
    if (!selected) return
    const node = dialog.current!
    node.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    moveImage(false)
    return () => {
      node.close()
      document.body.style.overflow = previous
      closing.current = false
      trigger.current?.focus({preventScroll:true})
    }
  }, [selected])
  function dismiss() {
    if (closing.current) return
    closing.current = true
    const motion = moveImage(true)
    if (motion) motion.onfinish = () => select(null)
    else select(null)
  }
  return <article ref={scene} className="kds-desk-intro oms">
    <header className="oms-header">
      <h1 tabIndex={-1}>KDS Desk</h1>
      <p>An Order Management System for tracking orders, managing items and customers, and creating vouchers.</p>
    </header>
    <section className="oms-gallery" aria-label="KDS Desk dashboards">
      <div ref={perch} className="oms-perch" aria-hidden="true"/>
      {exhibits.map(exhibit => <button type="button" className={'oms-card oms-'+exhibit.id} key={exhibit.id}
        onClick={event=>{trigger.current=event.currentTarget; select(exhibit)}}>
          <span className="oms-label"><exhibit.icon aria-hidden="true"/>{exhibit.title}<b aria-hidden="true">&#8599;</b></span>
        </button>)}
    </section>
    {selected && <dialog ref={dialog} className="oms-focus" aria-label={selected.title}
      onCancel={event=>{event.preventDefault(); dismiss()}} onClick={event=>{if(event.target===dialog.current) dismiss()}}>
      <figure ref={photo} className="oms-frame" data-exhibit={selected.id}>
        <figcaption>{selected.title}</figcaption>
        <button type="button" onClick={dismiss} aria-label="Close image" autoFocus>×</button>
        <img src={asset(selected.file)} alt={selected.alt}/>
      </figure>
    </dialog>}

    <footer className="oms-tech"><div><h2>Tech stack</h2><p>React · Vite · TypeScript · PostgreSQL · TanStack&nbsp;Query · Motion</p></div>
      <div><div className="oms-language-bar" aria-hidden="true">{languages.map(([name,pct,color])=><i key={name} style={{width:pct+'%',background:color}}/>)}</div>
      <ul aria-label="Source languages">{languages.map(([name,pct,color])=><li key={name}><i style={{background:color}}/>{name} <span>{pct}%</span></li>)}</ul></div>
    </footer>
  </article>
}

