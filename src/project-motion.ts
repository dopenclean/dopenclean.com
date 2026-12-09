import { flushSync } from 'react-dom'
import { commitScene } from './scene-history'
import { ghostImage } from './ghost-image'
import { albumWandAngle, readyPose, restingGrip, throwFrames } from './wand-poses'
import { foldedAlbum } from './folding-paper'
import { violetEffects } from './violet-spell'
import { projectCatalog } from './project-catalog'
import { ledgerArt } from './hyper-eater'
import { cameraPose } from './scene-transition'
import kdsStorm from './kds-storm.svg?no-inline'

export const kdsInkEcho = new Image()

let assets: Promise<void> | undefined
const stampAssets = new Map<string, Promise<void>>()
export function prepareStampAssets(id?: string) {
  if (id !== 'hyper-eater' && id !== 'kds-online-shop') return
  const prepared = stampAssets.get(id)
  if (prepared) return prepared
  const base = import.meta.env.BASE_URL + 'projects/'
  const sources = id === 'hyper-eater' ? [...ledgerArt, base+'hyper-eater-ripple.webp'] : [kdsStorm, base+'KDS_Desk.png']
  const artwork = sources.map(src => {
    const image = new Image()
    image.src = src
    return image.decode()
  })
  if (id === 'kds-online-shop') {
    kdsInkEcho.src = import.meta.env.BASE_URL + 'projects/kds-ink-echo.png'
    artwork.push(kdsInkEcho.decode())
  }
  const ready = Promise.allSettled(artwork).then(() => {})
  stampAssets.set(id, ready)
  return ready
}
export let projectAssetsReady = false
export function prepareProjectAssets() {
  if (!assets) {
    const ghost = new Image()
    ghost.src = `${import.meta.env.BASE_URL}helper-cast.webp`
    const flight = new Image()
    const flightArt = ghostImage('flight')
    flight.sizes = flightArt.sizes
    flight.srcset = flightArt.srcSet
    flight.src = flightArt.src
    const artwork = projectCatalog.map(({logo:src}) => {
      const image = new Image()
      image.src = src
      return image.decode()
    })
    assets = Promise.allSettled([...artwork, ghost.decode(), flight.decode(), document.fonts.load('1em "The Last Shuriken"'),
      document.fonts.load('1em "Bubble Sans"')]).then(() => { projectAssetsReady = true })
  }
  return assets
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, t: number) => a + (b-a)*t
const smooth = (t: number) => t*t*(3-2*t)
const tipPoint = new DOMPoint(0,-218)

// Keep one actor alive across the route change. Its pose, ink and paper all
// sample the same clock, including the exact exposure when the nib releases.
export async function projectScene(ghost: HTMLElement, target: HTMLElement, url: string, opening: boolean) {
  const root = document.getElementById('root')!
  if (root.inert) return
  const overlay = document.createElement('div')
  overlay.className = 'scene-transition project-transition'
  overlay.setAttribute('aria-hidden','true')
  overlay.inert = true
  root.inert = true
  const stop = new AbortController()
  const cancel = () => stop.abort()
  window.addEventListener('popstate',cancel,{once:true})
  let album: ReturnType<typeof foldedAlbum> | undefined
  let guide: HTMLElement | null = null
  const animations: Animation[] = []
  const originalVisibility = ghost.style.visibility
  function navigate(replay: boolean) {
    const needsScrollReset = window.scrollX !== 0 || window.scrollY !== 0
    commitScene(url, !opening, replay, true)
    flushSync(()=>window.dispatchEvent(new CustomEvent('scene-navigation', {detail:{foldingIn:opening}})))
    if (needsScrollReset) window.scrollTo(0,0)
  }
  function frames(duration: number, draw: (t: number)=>void) {
    return new Promise<void>((resolve,reject)=>{
      const start = performance.now()
      function tick(now: number) {
        if (stop.signal.aborted) { resolve(); return }
        const t=clamp((now-start)/duration)
        try { draw(t) } catch (err) { reject(err); return }
        if (t===1) resolve()
        else requestAnimationFrame(tick)
      }
      tick(start)
    })
  }
  try {
    const ready = prepareProjectAssets()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await ready
      if (!stop.signal.aborted) navigate(false)
      return
    }
    const start = ghost.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    const hit = new DOMPoint(box.left+box.width*.5,box.top+box.height*.5)
    const actor = ghost.cloneNode(true) as HTMLElement
    actor.className='manga-ghost project-caster'
    const width=ghost.offsetWidth || start.width
    const left=start.left+(start.width-width)/2, top=start.top+(start.height-width)/2
    actor.style.cssText=`left:${left}px;top:${top}px;width:${width}px`
    actor.style.setProperty('--album-facing',opening ? '1' : '-1')
    overlay.append(actor)
    document.body.append(overlay)
    const fx=violetEffects(overlay)
    const arm=actor.querySelector<SVGPathElement>('path[data-throw-arm]')!
    const grip=actor.querySelector<SVGGElement>('svg > g[transform]')!
    const wand=grip.querySelector<SVGGElement>('g')!
    const art=grip.ownerSVGElement!
    ghost.style.visibility='hidden'
    const restingArt = art.getScreenCTM()!
    const pivotX = left + width/2, pivotY = top + width/2
    function castMatrix(x: number,y: number,roll: number,sx=1,sy=sx) {
      return new DOMMatrix().translateSelf(pivotX+x,pivotY+y).rotateSelf(roll)
        .scaleSelf(sx,sy).translateSelf(-pivotX,-pivotY).multiplySelf(restingArt)
    }
    function nib(matrix: DOMMatrix, x: number, y: number, angle: number) {
      return tipPoint.matrixTransform(matrix.translate(x,y).rotate(angle))
    }
    function pose(shape: typeof readyPose, angle: number) {
      arm.setAttribute('d',shape.outline)
      grip.setAttribute('transform',`translate(${shape.x} ${shape.y})`)
      wand.setAttribute('transform',`rotate(${angle})`)
      actor.dataset.extended=String(shape!==readyPose)
    }
    function body(x: number,y: number,roll: number,sx=1,sy=sx) {
      actor.style.transform=`translate(${x}px,${y}px) rotate(${roll}deg) scale(${sx},${sy})`
    }
    if (opening) {
      if (!root.querySelector('[data-preparing-album]')) window.dispatchEvent(new Event('prepare-album'))
      const side = hit.x >= left+width/2 ? 1 : -1
      const windupAngle=side===1?300:211
      const release=throwFrames[1]
      let launch = nib(restingArt,readyPose.x,readyPose.y,readyPose.angle)
      let aimed = windupAngle
      let fired = false
      const flightMs=270
      const releaseMs=455, contactMs=releaseMs+flightMs
      const impactHold=168
      const headingAngle=()=>Math.atan2(hit.y-launch.y,hit.x-launch.x)
      const handoffMs=contactMs+impactHold
      await frames(handoffMs,t=>{
        const ms=t*handoffMs
        fx.clear()
        if (ms < releaseMs) {
          const gather=smooth(clamp(ms/300))
          const whip=clamp((ms-315)/(releaseMs-315))
          const swing=smooth(whip)
          const motion = [side*(-7*gather+15*swing),5*gather-8*swing,side*(-12*gather+23*swing),1+.05*swing,1-.045*gather] as const
          body(...motion)
          const matrix = castMatrix(...motion)
          const shape=whip<.24?readyPose:whip<.61?throwFrames[0]:release
          const aim=hit.matrixTransform(matrix.inverse())
          aimed=Math.atan2(aim.y-release.y,aim.x-release.x)*180/Math.PI+90
          const turn=(aimed-windupAngle+540)%360-180
          const angle = mix(readyPose.angle,windupAngle,gather)+turn*swing
          pose(shape,angle)
          fx.charge(nib(matrix,shape.x,shape.y,angle),clamp(ms/330))
        } else {
          if (!fired) {
            body(side*8,-3,side*11,1.05,.955)
            const matrix = castMatrix(side*8,-3,side*11,1.05,.955)
            const aim=hit.matrixTransform(matrix.inverse())
            aimed=Math.atan2(aim.y-release.y,aim.x-release.x)*180/Math.PI+90
            pose(release,aimed)
            launch=nib(matrix,release.x,release.y,aimed)
            fired=true
          }
          const travel=clamp((ms-releaseMs)/flightMs)
          const recoil=Math.sin(travel*Math.PI)*(1-travel)
          body(side*(8*(1-travel)-13*recoil),-3*(1-travel)+3*recoil,side*(11*(1-travel)-12*recoil))
          const recover=smooth(clamp((ms-releaseMs-75)/310))
          const shape=throwFrames[Math.min(throwFrames.length-1,1+Math.floor(recover*(throwFrames.length-1)))]
          const turn=(readyPose.angle-aimed+540)%360-180
          pose(shape,aimed+turn*recover)
          if (ms < contactMs) fx.flight(launch,hit,.12*travel+.88*travel**1.55)
          else {
            const drain=clamp((ms-contactMs)/140)
            if (drain<1) fx.flight(launch,hit,1,drain)
            const contact=(ms-contactMs)/490
            fx.impact(hit,contact+.015,headingAngle(),true)
            if (animations.length===0) {
              animations.push(target.animate([{transform:'none'},
                {transform:`translate(${side*5}px,3px) skewX(${-side*7}deg) scale(1.05,.91)`,offset:.35},
                {transform:'none'}],{duration:155}))
              target.parentElement?.querySelectorAll('a').forEach(link=>{
                if(link!==target) animations.push(link.animate([{opacity:1},{opacity:0,transform:'translateY(7px)'}],{duration:145,fill:'both'}))
              })
            }
          }
        }
      })
      await ready
      if (stop.signal.aborted) return
      navigate(false)
      const paper=root.querySelector<HTMLElement>('.project-paper')!
      guide=root.querySelector<HTMLElement>('.project-guide')!
      const endpoint=guide.getBoundingClientRect()
      const paperBox=paper.getBoundingClientRect()
      const heading=paper.querySelector('h1')!.getBoundingClientRect()
      const scale=Math.min(.58,box.width/heading.width)
      const paperX=hit.x-(heading.left-paperBox.left+heading.width*.5)*scale
      const paperY=hit.y-(heading.top-paperBox.top+heading.height*.5)*scale
      const endWidth=guide.offsetWidth
      guide.style.visibility='hidden'
      album=foldedAlbum(paper)
      const flyingArt = new Image()
      flyingArt.className = 'project-flight-art'
      const flightImage = ghostImage('flight')
      flyingArt.sizes = flightImage.sizes
      flyingArt.srcset = flightImage.srcSet
      flyingArt.src = flightImage.src
      actor.append(flyingArt)
      const direction = endpoint.left+endpoint.width/2 >= left+width/2 ? 1 : -1
      flyingArt.style.transform = `scaleX(${-direction})`
      await frames(800,t=>{
        const flight=smooth(clamp((t-.08)/.82))
        const unfold=smooth(clamp((t-.055)/.9))
        const lift=Math.sin(Math.PI*flight)
        const cx=mix(left+width*.5,endpoint.left+endpoint.width*.5,flight)
        const cy=mix(top+width*.5,endpoint.top+endpoint.height*.5,flight)-38*lift
        const push = Math.sin(Math.PI*clamp(t/.16))
        const bank = 6*flight-direction*20*lift
        actor.dataset.flying=String(flyingArt.naturalWidth>0 && t>.12 && t<.75)
        body(cx-left-width*.5-direction*5*push,cy-top-width*.5+4*push,bank,mix(1,endWidth/width,flight))
        pose(readyPose,readyPose.angle)
        album!.draw(unfold,mix(paperX,paperBox.left,flight),mix(paperY,paperBox.top,flight),
          mix(scale,1,flight),-4*Math.sin(Math.PI*unfold))
        fx.clear()
        if (t>.15 && t<.73) fx.slipstream(cx,cy,direction,bank,width*mix(1,endWidth/width,flight),lift)
        fx.impact(hit,(impactHold+t*800)/490+.015,headingAngle(),true)
        fx.impact({x:endpoint.left+endpoint.width*.52,y:endpoint.bottom-12},(t-.68)/.32,0)
      })
      if (stop.signal.aborted) return
      album.remove()
      album=undefined
      fx.clear()
      const landedX=endpoint.left+endpoint.width/2-left-width/2
      const landedY=endpoint.top+endpoint.height/2-top-width/2
      const landedScale=endWidth/width
      const tossPose=throwFrames[4]
      await frames(185,t=>{
        const dip=Math.sin(t*Math.PI)
        body(landedX,landedY+4*dip,6-9*dip,landedScale)
        pose(t<.42?readyPose:t<.78?throwFrames[5]:tossPose,readyPose.angle+41*smooth(t))
      })
      if (stop.signal.aborted) return
      const balance=new DOMPoint(0,-88)
      const releaseMatrix=wand.getScreenCTM()!
      const from=balance.matrixTransform(releaseMatrix)
      actor.style.setProperty('--album-facing','-1')
      pose(tossPose,albumWandAngle)
      const caught=wand.getScreenCTM()!
      const to=balance.matrixTransform(caught)
      const spinStart=Math.atan2(-releaseMatrix.c,releaseMatrix.d)*180/Math.PI
      const spinEnd=Math.atan2(-caught.c,caught.d)*180/Math.PI
      const spin=360+(spinEnd-spinStart+540)%360-180
      const unit=Math.hypot(releaseMatrix.a,releaseMatrix.b)
      const apex=Math.min(55, Math.max(8,Math.min(from.y,to.y)-138*unit-5))
      const air=document.createElementNS('http://www.w3.org/2000/svg','svg')
      air.classList.add('wand-in-flight')
      const prop=wand.cloneNode(true) as SVGGElement
      air.append(prop)
      overlay.append(air)
      wand.style.visibility='hidden'
      actor.insertAdjacentHTML('beforeend',cameraPose)
      const front=actor.querySelector<SVGSVGElement>('.camera-pose')!
      const muzzle=front.querySelector('[data-muzzle]')!
      muzzle.previousElementSibling!.remove()
      muzzle.remove()
      await frames(570,t=>{
        const arc=4*t*(1-t)
        const turn=smooth(clamp((t-.14)/.64))
        const facing=(turn<.5?1:-1)*(1-.13*Math.sin(Math.PI*turn))
        const frontView=turn>.22 && turn<.78
        actor.classList.toggle('facing-camera',frontView)
        front.style.visibility=frontView?'visible':'hidden'
        front.style.transform=`translateX(${(turn-.5)*5}px)`
        actor.style.setProperty('--album-facing',String(facing))
        body(landedX+3*Math.sin(2*Math.PI*t),landedY-4*arc,6-11*arc,landedScale)
        const x=mix(from.x,to.x,t), y=mix(from.y,to.y,t)-apex*arc
        prop.setAttribute('transform',`translate(${x} ${y}) rotate(${spinStart+spin*t}) scale(${unit}) translate(0 88)`)
      })
      if (stop.signal.aborted) return
      actor.classList.remove('facing-camera')
      front.remove()
      air.remove()
      wand.style.visibility=''
      await frames(185,t=>{
        const recoil=Math.sin(Math.PI*t)
        body(landedX,landedY+3*recoil,6+5*recoil,landedScale)
        pose(t<.26?tossPose:t<.66?throwFrames[5]:readyPose,albumWandAngle+9*recoil)
      })
    } else {
      const back=root.querySelector<HTMLElement>('.project-back')
      album=foldedAlbum(target,true)
      if (back) animations.push(back.animate([
        {transform:'translateX(0)'},{transform:'translateX(calc(-100% - 1.2rem))'}
      ],{duration:230,fill:'both',easing:'ease-in'}))
      await frames(1310,t=>{
        // The tip draws air first. The sheet follows, then the grip releases.
        const brace=smooth(clamp(t/.22))*(1-smooth(clamp((t-.89)/.11)))
        const tension=Math.sin(Math.PI*clamp((t-.22)/.66))
        body(-6*brace-3*tension,-3*brace,6-9*brace)
        // The album actor is mirrored. Negative local x reaches screen-right.
        const dx=-98*brace, dy=-46*brace
        pose(readyPose,albumWandAngle+30*brace)
        actor.dataset.extended=String(brace>.05)
        grip.setAttribute('transform',`translate(${readyPose.x+dx} ${readyPose.y+dy})`)
        arm.setAttribute('d',`M173 264Q${162+dx*.4} ${299+dy} ${147+dx} ${321+dy}c-14 1-24 13-23 25c1 15 12 26 27 26q16 0 24-19Q${194+dx*.35} 341 205 326`)
        const matrix = castMatrix(-6*brace-3*tension,-3*brace,6-9*brace)
        const mouth=nib(matrix,readyPose.x+dx,readyPose.y+dy,albumWandAngle+30*brace)
        album!.absorb(mouth,clamp((t-.22)/.67))
        fx.clear()
        fx.intake(mouth,t)
      })
      if (stop.signal.aborted) return
      album.remove()
      album=undefined
      fx.clear()
      overlay.dataset.returning=''
      navigate(true)
      // Hold the paper catch until the real Helper art and fonts have decoded.
      while (!root.querySelector('header[data-loading="false"] [data-helper-landing]') && !stop.signal.aborted)
        await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      if (stop.signal.aborted) return
      const slot=root.querySelector<HTMLElement>('[data-helper-landing]')!
      const held=slot.querySelector<HTMLElement>('[data-wand-art]')!
      const end=held.getBoundingClientRect()
      const sprite=slot.querySelector<HTMLImageElement>('img[src$="helper-flight.webp"]')
      if (sprite?.naturalWidth) {
        const flightArt=sprite.cloneNode(false) as HTMLImageElement
        flightArt.removeAttribute('style')
        flightArt.className='project-flight-art'
        actor.append(flightArt)
      }
      const dx=end.left+end.width/2-(left+width/2)
      const dy=end.top+end.height/2-(top+width/2)
      const travel=Math.hypot(dx,dy)
      const direction=dx<=0?-1:1
      const lift=Math.min(58,travel*.17)
      const endScale=end.width/width
      await frames(820,t=>{
        // Push off opposite the travel direction, dive, then flare the hem
        // into the airflow before the upright pose catches the landing.
        const crouch=Math.sin(Math.PI*clamp(t/.17))
        const u=clamp((t-.13)/.75)
        const distance=1-(1-u*u)**3
        const arc=Math.sin(Math.PI*distance)
        const brake=Math.sin(Math.PI*clamp((t-.68)/.32))
        const speed=6*u*(1-u*u)**2
        const x=dx*distance-direction*(7*crouch-5*brake)
        const y=dy*distance-lift*arc+4*crouch-4*brake
        const scale=mix(1,endScale,distance)
        const bank=direction*Math.atan2(dy-lift*Math.PI*Math.cos(Math.PI*distance),Math.max(1,Math.abs(dx)))*180/Math.PI
        const pitch=6*(1-distance)+crouch*9+bank*Math.min(1,speed)*.62-direction*brake*10
        const flying=!!sprite?.naturalWidth && t>=.16 && t<.81
        actor.dataset.flying=String(flying)
        if(t>=.48) actor.style.setProperty('--album-facing','1')
        if (t>=.81 && !actor.dataset.windup) {
          // Match the first blue casting cel, including the hand over its grip.
          actor.dataset.windup='true'
          grip.setAttribute('transform',`translate(${restingGrip.x} ${restingGrip.y})`)
          wand.setAttribute('transform',`rotate(${restingGrip.angle})`)
        }
        const turn=Math.sin(Math.PI*clamp((t-.75)/.12))
        body(x,y,pitch,scale*(1+.085*speed+.035*crouch-.18*turn),scale*(1-.075*speed-.09*crouch+.065*brake))
        fx.clear()
        if (speed>.25) fx.slipstream(left+width/2+x,top+width/2+y,direction,pitch,width*scale,speed)
      })
      if (stop.signal.aborted) return
      // Keep the landing cel painted while React activates the spell and GSAP
      // installs its first cel. Remove the overlay on the same paint as takeover.
      flushSync(()=>window.dispatchEvent(new Event('project-landing-complete')))
      const panel=root.querySelector<HTMLElement>('[data-caster]')?.parentElement
      while (panel?.isConnected && !stop.signal.aborted &&
        panel.dataset.casting!=='true' && !panel.querySelector('nav:not([inert])')) {
        await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      }
    }
  } finally {
    album?.remove()
    ghost.style.visibility=originalVisibility
    if (guide) guide.style.visibility=''
    animations.forEach(a=>a.cancel())
    overlay.remove()
    root.inert=false
    window.removeEventListener('popstate',cancel)
    if (opening) window.dispatchEvent(new Event('project-fold-complete'))
  }
}

