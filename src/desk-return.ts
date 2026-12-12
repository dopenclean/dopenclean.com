import { effectPixelRatio } from './draw-frames'
import { trackLanding } from './kds-landing'
import { deskCastArt } from './kds-desk-cast'
import { drawKdsBody } from './kds-body'

// Prepare the actor and its effects layer while Desk is idle. The live Desk
// supplies the surface for the cut, with the real menu already underneath.
const prepared = new WeakMap<HTMLElement, ReturnType<typeof createFilm>>()

function createFilm(desk: HTMLElement) {
  const film = document.createElement('div')
  film.className = 'kds-film kds-window-film helperTypography'
  film.dataset.standby = ''
  film.dataset.deskReturn = ''
  film.inert = true
  film.setAttribute('aria-hidden','true')
  const guide = desk.closest('.project-desk')!.querySelector<HTMLElement>('.project-guide')!
  const ghost = guide.cloneNode(true) as HTMLElement
  const actor = drawKdsBody(ghost.querySelector('svg')!)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const dpr = effectPixelRatio(2)
  canvas.width = Math.ceil(innerWidth*dpr)
  canvas.height = Math.ceil(innerHeight*dpr)
  ctx.scale(dpr,dpr)
  ctx.fillRect(0,0,1,1)
  ctx.clearRect(0,0,1,1)
  const room = desk.closest('main')!.previousElementSibling as HTMLElement
  const landingGuide = room.querySelector<HTMLElement>('.project-guide')!
  const landing = trackLanding(landingGuide)
  const perch = trackLanding(guide)
  const size = guide.offsetWidth
  Object.assign(ghost.style,{width:size+'px',height:size+'px',top:'0',left:'0',right:'auto',margin:'0',animation:'none',transformOrigin:'center'})
  const screen = desk.closest('main')!
  const scroll = screen.scrollTop
  const start = perch(performance.now()).point
  const art = deskCastArt(ctx,{opening:false,screen},ghost,actor,start,size,0)
  const pose = landing(performance.now())
  art.draw(0,pose.point,pose.angle)
  film.append(canvas,ghost)
  document.body.append(film)
  return {film,art,start,perch,landing,scroll,width:innerWidth,height:innerHeight}
}

export function prepareDeskReturn(desk: HTMLElement) {
  const stage = createFilm(desk)
  prepared.set(desk,stage)
  return () => {
    if (prepared.get(desk) === stage) {
      prepared.delete(desk)
      stage.film.remove()
    }
  }
}

export function playDeskReturn(guide:HTMLElement, landingGuide:HTMLElement, change:()=>void, done:()=>void) {
  const screen = guide.closest('main')!
  const desk = screen.querySelector<HTMLElement>('.oms')!
  let stage = prepared.get(desk)
  prepared.delete(desk)
  if (!stage || stage.width !== innerWidth || stage.height !== innerHeight) {
    stage?.film.remove()
    stage = createFilm(desk)
  }
  const {film,art,start,perch,landing,scroll} = stage
  const began = performance.now()
  const source = perch(began).point
  start.x = source.x
  start.y = source.y + scroll - screen.scrollTop
  const room = landingGuide.closest('main')!
  screen.inert = true
  screen.setAttribute('data-window-cast','')
  guide.style.visibility = landingGuide.style.visibility = 'hidden'
  delete film.dataset.standby
  let frame = 0, closed = false
  function finish() {
    if (closed) return
    closed = true
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',finish)
    art.clear()
    screen.removeAttribute('data-cut-complete')
    screen.removeAttribute('data-window-cast')
    film.remove()
    guide.style.removeProperty('visibility')
    landingGuide.style.removeProperty('visibility')
    change()
    room.inert = false
    done()
  }
  function tick(now:number) {
    const pose = landing(now)
    art.draw(now-began,pose.point,pose.angle)
    if (now-began >= art.duration) finish()
    else frame = requestAnimationFrame(tick)
  }
  window.addEventListener('resize',finish,{once:true})
  tick(began)
  return finish
}
