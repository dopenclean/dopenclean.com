import { KdsDesk, prepareDesk } from './kds-desk'
import { traverseToHelper } from './scene-history'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { GhostWithWand } from './helper-spell'
import { projectCatalog, type Project } from './project-catalog'
import { prepareProjectAssets, prepareStampAssets, projectAssetsReady, projectScene } from './project-motion'
import { prepareFold } from './folding-paper'
import { prepareAlbumDust } from './album-dust'
import { albumWandAngle } from './wand-poses'
import { stitchStamp } from './stamp-stitch'
import { castGoldTide } from './gold-cast'
import { HyperEaterLedger } from './hyper-eater'
import { KdsSplit, type KdsView } from './kds-split'
import { BayLightning } from './kds-window-light'
import { prepareStorefront } from './kds-storefront'
import { kdsBranchCast } from './kds-window'
import { kdsCast } from './kds-cast'
import './projects.css'

function projectInHistory() {
  const slug = new URLSearchParams(location.search).get('project') ?? history.state?.projectId
  return projectCatalog.find(p => p.id === slug)
}

function viewInHistory(): KdsView | null {
  if (projectInHistory()?.id !== 'kds-online-shop') return null
  const view = new URLSearchParams(location.search).get('view')
  return view === 'storefront' || view === 'desk' ? view : null
}

function prepareBranch(view: KdsView | null) {
  if (view === 'storefront') return prepareStorefront()
  if (view === 'desk') return prepareDesk()
  return Promise.resolve()
}

function Stamp({ project }: { project: Project }) {
  return <span className={`stamp-cut stamp-${project.id}`} data-print={project.id}
    style={{ '--ink':project.ink, '--stock':project.stock } as CSSProperties}>
    <span className="stamp-face"><span className="stamp-print">
      {project.id === 'hyper-eater' && <svg className="stamp-wake" aria-hidden="true" viewBox="0 0 190 98" preserveAspectRatio="none"><path d="M-6 84Q34 84 66 58M-4 92Q34 92 59 71"/></svg>}
      <img className="stamp-logo" src={project.logo} alt="" draggable={false}/>
    </span><span className="stamp-name">{project.name}</span></span>
    <i className="stamp-eyelet" aria-hidden="true"/>
  </span>
}

export function Projects({preparing = false}: {preparing?: boolean}) {
  const [ready,setReady] = useState(() => projectAssetsReady && !projectInHistory())
  const [project,selectProject] = useState(projectInHistory)
  const [view,setView] = useState(viewInHistory)
  const displayedView = useRef(view)
  const pending = useRef(0)
  const ghost = useRef<HTMLDivElement>(null)
  const deskGhost = useRef<HTMLDivElement>(null)
  const paper = useRef<HTMLDivElement>(null)
  const ledger = useRef<HTMLDivElement>(null)
  const [ledgerPrepared,setLedgerPrepared] = useState(false)
  const [deskPrepared,setDeskPrepared] = useState(false)
  const goldOpen = project?.id === 'hyper-eater'
  const galleryScroll = useRef(history.state?.galleryScroll ?? 0)
  const selectedStamp = useRef<string | undefined>(project?.id)
  const finishMove = useRef<(() => void) | undefined>(undefined)

  useEffect(()=>{
    let mounted=true
    void Promise.all([prepareProjectAssets(),prepareStampAssets(projectInHistory()?.id),prepareBranch(viewInHistory())]).then(()=>{ if (mounted) setReady(true) })
    return ()=>{
      mounted=false
      pending.current++
      finishMove.current?.()
    }
  },[])

  useEffect(()=>{
    if (preparing) return
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = restoration }
  },[preparing])

  // Prepare only the destinations of the currently settled menu.
  useEffect(()=>{
    if (!ready || view || (project && project.id !== 'kds-online-shop')) return
    let active = true
    let releaseFold: (() => void) | undefined
    let timer:number, idle:number | undefined
    function prepare() {
      if (document.hidden || (!preparing && document.querySelector('.scene-transition,.stamp-action,.kds-film'))) {
        timer=window.setTimeout(schedule,300)
      } else if (project) {
        void prepareBranch('desk').then(()=>{ if (active) setDeskPrepared(true) })
        void prepareBranch('storefront')
      } else if (paper.current) {
        const animated = !matchMedia('(prefers-reduced-motion: reduce)').matches
        if (animated) releaseFold = prepareFold(paper.current, !preparing)
        if (!preparing) {
          if (animated) prepareAlbumDust(paper.current)
          if (animated) window.dispatchEvent(new Event('prepare-helper-return'))
          void prepareStampAssets('kds-online-shop')
          void prepareStampAssets('hyper-eater')?.then(()=>{ if (active) setLedgerPrepared(true) })
        }
      }
    }
    function schedule() {
      if (window.requestIdleCallback) idle=window.requestIdleCallback(prepare)
      else timer=window.setTimeout(prepare,150)
    }
    schedule()
    return ()=>{active=false; releaseFold?.(); clearTimeout(timer); if (idle!==undefined) window.cancelIdleCallback(idle)}
  },[ready,project,view,preparing])

  function display(next: Project | undefined, nextView: KdsView | null = null) {
    if (next && !project) window.dispatchEvent(new Event('discard-helper-return'))
    const interrupted = !!finishMove.current
    finishMove.current?.()
    finishMove.current = undefined
    const currentView = displayedView.current
    const id = (next || project)?.id ?? selectedStamp.current
    selectedStamp.current = id
    const activePaper = () => ledger.current && !ledger.current.inert ? ledger.current : paper.current
    const findPrint = () => activePaper()?.querySelector<HTMLElement>(`[data-print="${id}"]`)
    const source = findPrint()
    if (project?.id === next?.id) {
      if (next?.id === 'kds-online-shop' && currentView !== nextView) {
        const change = () => {
          const needsScrollReset = window.scrollX !== 0 || window.scrollY !== 0
          displayedView.current = nextView
          flushSync(() => setView(nextView))
          if (needsScrollReset) window.scrollTo(0,0)
        }
        const focus = () => {
          finishMove.current = undefined
          const selector = nextView ? 'h1' : `[data-kds-choice="${currentView}"]`
          const container = nextView === 'desk' ? deskGhost.current?.closest('main') : paper.current
          container?.querySelector<HTMLElement>(selector)?.focus({preventScroll:true})
        }
        if (ghost.current && (currentView === null || nextView === null) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          finishMove.current = kdsBranchCast(currentView === 'desk' ? deskGhost.current! : ghost.current, !!nextView, (nextView ?? currentView)!, change, focus,
            () => nextView === 'desk' ? deskGhost.current! : ghost.current!)
        } else {
          change()
          focus()
        }
        return
      }
      if (interrupted) {
        const target = next ? activePaper()?.querySelector<HTMLElement>('h1') : source?.closest('button')
        target?.focus({preventScroll:true})
      }
      return
    }
    if (next) galleryScroll.current = scrollY
    const changeSheet = () => {
      const targetY = next ? 0 : galleryScroll.current
      const needsScrollReset = window.scrollX !== 0 || window.scrollY !== targetY
      displayedView.current = nextView
      flushSync(()=>{ selectProject(next); setView(nextView) })
      if (needsScrollReset) window.scrollTo(0,targetY)
      return findPrint()
    }
    const focusSheet = () => {
      const focus = next ? activePaper()?.querySelector<HTMLElement>('h1') : findPrint()?.closest('button')
      focus?.focus({preventScroll:true})
    }
    if (view || nextView || (!source && id !== 'kds-online-shop') || !ghost.current || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      changeSheet()
      focusSheet()
      return
    }
    const animate = id === 'kds-online-shop' ? kdsCast : id === 'hyper-eater' ? castGoldTide : stitchStamp
    finishMove.current = animate(source ?? paper.current!,ghost.current,!!next,changeSheet,()=>{
      finishMove.current=undefined
      focusSheet()
    })
  }
  async function selectBranch(branch: KdsView) {
    const request = ++pending.current
    await prepareBranch(branch)
    if (pending.current !== request) return
    const url = new URL(location.href)
    url.searchParams.set('view',branch)
    history.pushState({...history.state,kdsView:branch},'',url)
    display(project,branch)
  }
  useEffect(()=>{
    const sync=async ()=>{
      const request = ++pending.current
      if (!/\/projects(?:\.html)?\/?$/.test(location.pathname)) return
      const targetView = viewInHistory()
      await Promise.all([prepareBranch(targetView), prepareStampAssets(projectInHistory()?.id)])
      if (request === pending.current) display(projectInHistory(),targetView)
    }
    window.addEventListener('popstate',sync)
    return ()=>window.removeEventListener('popstate',sync)
  },[project,view])

  function back() {
    pending.current++
    if (view) {
      if (history.state?.kdsView) history.back()
      else {
        const url = new URL(location.href)
        url.searchParams.delete('view')
        history.replaceState(history.state,'',url)
        display(project)
      }
    } else if (history.state?.projectId) history.back()
    else {
      const url = new URL(location.href)
      url.searchParams.delete('project')
      history.replaceState(null,'',url)
      display(undefined)
    }
  }

  const deskOpen = view === 'desk'
  const albumReady = !project && projectAssetsReady
  return <><main className="project-page helperTypography" hidden={!ready && !albumReady} inert={preparing || deskOpen} aria-hidden={preparing || deskOpen || undefined} data-preparing-album={preparing || undefined} data-gold={goldOpen || undefined}>
    {ready && project?.id === 'hyper-eater' && <div className="he-breeze" aria-hidden="true">
      <svg viewBox="0 0 200 36"><path d="M3 24C48 26 81 6 121 10S169 21 197 15C165 25 146 14 120 13S51 30 3 24Z"/></svg>
      <svg viewBox="0 0 200 36"><path d="M4 19C58 26 98 5 159 13C105 10 61 29 4 19ZM135 18Q166 14 193 19Q163 17 135 18Z"/></svg>
    </div>}
    {project ? <button className="project-back" onClick={back}>{view === 'storefront' ? '← KDS projects' : '← All projects'}</button> :
      <a data-scene-back="" className="project-back" href={`${import.meta.env.BASE_URL}helper`} onClick={e=>{
        if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
        e.preventDefault()
        if (traverseToHelper()) return
        void projectScene(ghost.current!,paper.current!,e.currentTarget.href,false)
      }}>← Back</a>}
    {project?.id === 'kds-online-shop' && view !== 'storefront' && <BayLightning active={!deskOpen}/>}
    <div className="project-desk">
      <div ref={ghost} className="manga-ghost project-guide" data-wand-art="" data-lowered="true" aria-hidden="true"><GhostWithWand electricArt atReady angle={albumWandAngle}/></div>
      {!goldOpen && <div ref={paper} className="project-paper">
        {project?.id === 'kds-online-shop' ? <KdsSplit view={deskOpen ? null : view} onSelect={selectBranch}/> : project ? <article className="project-story" key={project.id} style={{'--ink':project.ink} as CSSProperties}>
          <header><Stamp project={project}/><div><h1 tabIndex={-1}>{project.name}</h1></div></header>
        </article> : <>
          <header className="project-mast"><h1 className="project-heading">Projects</h1>
          </header>
          <div className="stamp-grid">{projectCatalog.map(item=><button type="button" className="project-stamp" key={item.id}
            onClick={async ()=>{
              const request = ++pending.current
              await prepareStampAssets(item.id)
              if (request !== pending.current) return
              const url=new URL(location.href)
              if(item.id==='hyper-eater' || item.id==='kds-online-shop') url.searchParams.set('project',item.id)
              history.pushState({projectId:item.id,galleryScroll:scrollY},'',url)
              display(item)
            }}><Stamp project={item}/></button>)}</div>
        </>}
      </div>}
      {(goldOpen || ledgerPrepared) && <div ref={ledger} className="project-paper he-paper" inert={!goldOpen} aria-hidden={goldOpen ? undefined : true}>
        <article className="project-story" style={{'--ink':projectCatalog[0].ink} as CSSProperties}>
          <header><Stamp project={projectCatalog[0]}/><div><h1 tabIndex={-1}>{projectCatalog[0].name}</h1><small className="he-meta"><span>March 2026 to present</span><a className="he-site" href="https://HyperEater.monster" target="_blank" rel="noopener noreferrer">HyperEater.monster ↗</a></small></div></header>
          <HyperEaterLedger/>
        </article>
      </div>}
    </div>
  </main>
    {project?.id === 'kds-online-shop' && (deskPrepared || deskOpen) && <main
      className="project-page helperTypography oms-screen" hidden={!ready || !deskOpen} inert={!deskOpen}
      aria-hidden={!deskOpen || undefined}>
      <button className="project-back" onClick={back}>← KDS projects</button>
      <div className="project-desk">
        <div ref={deskGhost} className="manga-ghost project-guide" data-wand-art="" data-lowered="true" aria-hidden="true">
          <GhostWithWand electricArt atReady angle={albumWandAngle}/>
        </div>
        <div className="project-paper"><KdsDesk active={deskOpen && ready}/></div>
      </div>
    </main>}
  </>
}

