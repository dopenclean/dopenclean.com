import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { prepareDeskReturn } from './desk-return'
import { FiColumns, FiFileText, FiGrid, FiList, FiUsers } from 'react-icons/fi'
import { deskGrip, drawKdsBody } from './kds-body'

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
  return Promise.allSettled([
    document.fonts.load('400 1em "KDS General Sans"'), document.fonts.load('500 1em "KDS General Sans"'),
  ])
}

export function KdsDesk({active}: {active: boolean}) {
  const scene = useRef<HTMLElement>(null)
  const perch = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const photo = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const closing = useRef(false)
  const pendingExhibit = useRef(0)
  const opening = useRef<Animation | null>(null)
  const [selected, select] = useState<typeof exhibits[number] | null>(null)
  const [imageError, setImageError] = useState('')
  useLayoutEffect(() => {
    if (!active) return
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
      const left = slot.left-origin.left+(slot.width-guide.offsetWidth)/2
      // Allow for the wand glow above the character's square artwork.
      const top = slot.top-origin.top+(slot.height-guide.offsetHeight)/2+10
      desk.style.setProperty('--oms-left', left+'px')
      desk.style.setProperty('--oms-top', top+'px')
    }
    let observer: ResizeObserver | undefined
    if (!CSS.supports('(position-anchor: --oms-perch) and (left: anchor(center))')) {
      position()
      observer = new ResizeObserver(position)
      observer.observe(desk)
      observer.observe(perch.current!)
    }
    return () => { pendingExhibit.current++; observer?.disconnect(); guide.removeAttribute('data-action-body') }
  }, [active])
  useLayoutEffect(() => {
    if (!selected) return
    if (!active) { select(null); return }
    const node = dialog.current!
    node.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const row = trigger.current!.getBoundingClientRect()
      const frame = photo.current!.getBoundingClientRect()
      const x = row.left + (row.width-frame.width)/2 - frame.left
      const y = row.top + (row.height-frame.height)/2 - frame.top
      const scale = Math.min(.85, row.width/frame.width, row.height/frame.height)
      opening.current = photo.current!.animate([
        { transform:`translate(${x}px,${y}px) scale(${scale})`, opacity:0 },
        { transform:'translate(0px,0px) scale(1)', opacity:1 },
      ], {duration:620, easing:'cubic-bezier(.42,.02,.19,1)', fill:'both'})
    }
    return () => {
      opening.current?.cancel()
      opening.current = null
      node.close()
      document.body.style.overflow = previous
      closing.current = false
      trigger.current?.focus({preventScroll:true})
    }
  }, [selected, active])
  useLayoutEffect(() => {
    if (!active) return
    function syncExhibit() {
      pendingExhibit.current++
      if (new URLSearchParams(location.search).get('view') !== 'desk') return
      const exhibit = exhibits.find(item => item.id === history.state?.deskExhibit)
      const button = exhibit && scene.current?.querySelector<HTMLButtonElement>('.oms-'+exhibit.id)
      if (exhibit && button) {
        if (closing.current) {
          closing.current = false
          dialog.current?.removeAttribute('data-closing')
          if (opening.current) {
            opening.current.onfinish = null
            opening.current.updatePlaybackRate(1)
            opening.current.play()
          }
        }
        void openExhibit(exhibit, button, false)
      } else if (dialog.current) dismiss()
    }
    syncExhibit()
    window.addEventListener('popstate', syncExhibit)
    return () => window.removeEventListener('popstate', syncExhibit)
  }, [active])
  async function openExhibit(exhibit: typeof exhibits[number], button: HTMLButtonElement, push = true) {
    const request = ++pendingExhibit.current
    const image = new Image()
    image.src = asset(exhibit.file)
    setImageError('')
    try {
      await image.decode()
      if (request !== pendingExhibit.current || !button.isConnected) return
      if (push) history.pushState({...history.state, deskExhibit: exhibit.id}, '')
      trigger.current = button
      select(exhibit)
    } catch {
      if (request === pendingExhibit.current) setImageError('Image could not load. Select it again to retry.')
    }
  }
  function dismiss() {
    if (closing.current) return
    if (history.state?.deskExhibit) {
      history.back()
      return
    }
    closing.current = true
    const motion = opening.current
    if (!motion || !motion.currentTime) { select(null); return }
    dialog.current!.dataset.closing = ''
    motion.onfinish = () => select(null)
    motion.updatePlaybackRate(-1.18)
    motion.play()
  }
  useEffect(() => {
    const desk = scene.current
    if (!desk || !active || selected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const main = desk.closest('main')!
    let release: (() => void) | undefined
    let idle: number | undefined, timer: number | undefined
    function prepare() {
      if (!main.inert && !release) release = prepareDeskReturn(desk!)
    }
    function schedule() {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(prepare)
      else timer = window.setTimeout(prepare,120)
    }
    if (!main.inert) schedule()
    main.addEventListener('kds-window-settled',schedule)
    return () => {
      main.removeEventListener('kds-window-settled',schedule)
      if (idle !== undefined) window.cancelIdleCallback(idle)
      clearTimeout(timer)
      release?.()
    }
  },[active,selected,imageError])

  return <article ref={scene} className={active ? 'kds-desk-intro oms' : 'oms-standby'} inert={!active} aria-hidden={active ? undefined : true}>
    <header className="oms-header">
      <h1 tabIndex={-1}>KDS Desk</h1>
      <p>An Order Management System for tracking orders, managing items and customers, and creating vouchers.</p>
    </header>
    <section className="oms-gallery" aria-label="KDS Desk dashboards">
      <div ref={perch} className="oms-perch" aria-hidden="true"/>
      {exhibits.map(exhibit => <button type="button" className={'oms-card oms-'+exhibit.id} key={exhibit.id}
        onClick={event=>void openExhibit(exhibit,event.currentTarget)}>
          <span className="oms-label"><exhibit.icon aria-hidden="true"/>{exhibit.title}<b aria-hidden="true">&#8599;</b></span>
        </button>)}
    </section>
    {imageError && <p role="status">{imageError}</p>}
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

