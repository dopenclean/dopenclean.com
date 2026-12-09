import { effectPixelRatio } from './draw-frames'
import { drawKdsBody, kdsArtMatrix } from './kds-body'
import { drawKdsBolt } from './kds-discharge'
import { deskCastArt } from './kds-desk-cast'
import type { KdsView } from './kds-split'
import { albumWandAngle, readyPose } from './wand-poses'

const mix = (a: number, b: number, t: number) => a + (b-a)*t
function beat(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time-start)/(end-start)))
  return t*t*(3-2*t)
}

type Point = { x: number; y: number }
const center = (r: DOMRect) => ({x:r.left+r.width/2, y:r.top+r.height/2})
function hoverAngle(guide: HTMLElement) {
  const transform = getComputedStyle(guide).transform
  if (transform === 'none') return 0
  const matrix = new DOMMatrixReadOnly(transform)
  return Math.atan2(matrix.b, matrix.a) * 180 / Math.PI
}

function trackLanding(guide: HTMLElement) {
  const measured = center(guide.getBoundingClientRect())
  const transform = getComputedStyle(guide).transform
  const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
  const hover = guide.getAnimations().find(animation => animation instanceof CSSAnimation &&
    (animation.animationName === 'kds-hover' || animation.animationName === 'oms-hover')) as CSSAnimation | undefined
  const tilt = Math.atan2(matrix.b,matrix.a)*180/Math.PI
  if (!hover) return () => ({point:measured, angle:tilt})
  const menu = hover.animationName === 'kds-hover'
  const duration = Number(hover.effect!.getComputedTiming().duration)
  const clock = Number(document.timeline.currentTime)
  const phase = Number(hover.currentTime)
  // The idle keyframes move vertically and rotate about the centre. Sample the
  // same cycle from its clock without measuring the hidden SVG on each frame.
  return (now: number) => {
    const cycle = ((phase + now - clock) % duration) / duration
    const lift = (1 - Math.cos(2*Math.PI*cycle)) / 2
    return {point:{x:measured.x, y:measured.y-matrix.f-(menu?7:4)*lift},
      angle:menu ? 6-3*lift : 0}
  }
}
function pin(el: HTMLElement, r: DOMRect) {
  Object.assign(el.style,{position:'absolute',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',boxSizing:'border-box'})
}

export function kdsBranchCast(guide: HTMLElement, opening: boolean, branch: KdsView, change: () => void, done: () => void) {
  const main = guide.closest('main')!
  const desk = branch === 'desk'
  const surface = desk ? '.oms' : '.shop-screen'
  const old = main.querySelector<HTMLElement>(opening ? '.kds-split' : surface)!
  const oldRect = old.getBoundingClientRect()
  const choice = `[data-kds-choice="${branch}"] img`
  const departingBadge = opening ? old.querySelector(choice)!.getBoundingClientRect() : null
  const film = document.createElement('div')
  film.className = 'kds-film kds-window-film helperTypography'
  film.setAttribute('aria-hidden','true')
  film.inert = true
  const sky = document.createElement('div')
  sky.className = opening ? 'kds-departure-storm' : desk ? 'kds-departure-desk' : 'kds-departure-map'
  sky.style.inset = '0'
  film.append(sky)
  // A cloned video has no current frame. Hold the actual displayed frame through the return.
  const video = old.querySelector('video')
  const frozen = old.cloneNode(!video) as HTMLElement
  if (video) {
    const still = document.createElement('canvas')
    if (video.readyState >= 2) {
      const scale = Math.min(1, oldRect.width * effectPixelRatio(2) / video.videoWidth)
      still.width = Math.max(1, Math.round(video.videoWidth * scale))
      still.height = Math.max(1, Math.round(video.videoHeight * scale))
      still.getContext('2d')!.drawImage(video,0,0,still.width,still.height)
      Object.assign(still.style,{position:'static',width:'100%',height:'100%',display:'block'})
      frozen.replaceChildren(still)
    } else {
      const image = new Image()
      image.src = video.poster
      frozen.replaceChildren(image)
    }
  }
  pin(frozen,oldRect)
  const originalCaptions = opening ? null : main.querySelector<HTMLElement>('.shop-details')
  const captions = originalCaptions?.cloneNode(true) as HTMLElement | undefined
  if (captions && originalCaptions) {
    pin(captions, originalCaptions.getBoundingClientRect())
    film.append(captions)
  }
  const start = center(guide.getBoundingClientRect())
  const startAngle = hoverAngle(guide)
  const size = guide.offsetWidth
  const ghost = guide.cloneNode(true) as HTMLElement
  ghost.style.width = ghost.style.height = size+'px'
  Object.assign(ghost.style,{top:'0',left:'0',right:'auto',margin:'0',animation:'none',transformOrigin:'center'})
  const canvas = document.createElement('canvas')
  const dpr = effectPixelRatio(2)
  const width=innerWidth, height=innerHeight
  canvas.width = Math.ceil(width*dpr); canvas.height = Math.ceil(height*dpr)
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr,dpr)
  let curtains: HTMLElement[] | undefined
  if (desk && !opening) {
    const face = sky
    face.classList.add('desk-cut-face')
    face.append(frozen)
    curtains = [face,face.cloneNode(true)].map(content => {
      const half = document.createElement('div')
      half.className = 'desk-cut-half'
      half.append(content)
      film.append(half)
      return half
    })
  } else {
    film.append(frozen)
  }
  film.append(canvas,ghost)
  main.inert = true
  main.setAttribute('data-window-cast','')
  change()
  const actor = drawKdsBody(ghost.querySelector('svg')!)
  const thumb = (opening ? frozen : main).querySelector<HTMLImageElement>(choice)!
  const badge = departingBadge ?? thumb.getBoundingClientRect()
  // The two KDS marks have the same square cut into the upper corner.
  const square = {x:badge.left+.807*badge.width, y:badge.top+.296*badge.height}
  const screen = opening ? main.querySelector<HTMLElement>(surface)! : frozen
  const bounds = opening ? screen.getBoundingClientRect() : oldRect
  const details = main.querySelector<HTMLElement>(opening ? (desk ? '.oms' : '.shop-details') : '.kds-split')!
  const landing = trackLanding(guide)
  const scrollStart = {x:scrollX, y:scrollY}
  let scrollOffset = {x:0, y:0}
  function readScroll() { scrollOffset = {x:scrollStart.x-scrollX, y:scrollStart.y-scrollY} }
  const phone = matchMedia('(max-width:36rem)').matches
  const street = {x: phone ? .51 : .53, y: phone ? .43 : .55}
  const deskArt = desk ? deskCastArt(ctx, opening, screen, frozen, details, thumb, badge, square, ghost, actor, start, size, startAngle, curtains) : null
  const capturePoint = center(bounds)
  let caughtAt: Point | undefined
  // All geometry comes from the two live pages. Insert the film after those reads.
  guide.style.visibility = 'hidden'
  document.body.append(film)
  let frame = 0, closed = false
  const began = performance.now()
  function finish() {
    if (closed) return
    closed = true
    cancelAnimationFrame(frame)
    deskArt?.clear()
    film.remove()
    guide.style.removeProperty('visibility')
    screen.style.removeProperty('transform')
    screen.style.removeProperty('clip-path')
    details.style.removeProperty('opacity')
    main.inert = false
    main.removeAttribute('data-window-cast')
    main.querySelector('video')?.dispatchEvent(new Event('window-open'))
    window.removeEventListener('resize',finish)
    window.removeEventListener('scroll',readScroll)
    done()
  }
  function stroke(from: Point, to: Point, progress: number, t: number, alpha: number) {
    const dx=(to.x-from.x)*progress, dy=(to.y-from.y)*progress
    const len=Math.max(1,Math.hypot(dx,dy))
    const bend=Math.min(12,len*.1)*(Math.sin(Math.floor(t/48)*2.1)>.1?1:-.68)
    ctx.save()
    ctx.translate(from.x,from.y)
    ctx.rotate(Math.atan2(dy,dx))
    ctx.beginPath(); ctx.moveTo(0,0)
    ctx.lineTo(len*.39,-bend);ctx.lineTo(len*.35,bend*.45);ctx.lineTo(len*.72,-bend*.2);ctx.lineTo(len,0)
    ctx.globalAlpha=alpha;ctx.strokeStyle='#419aff';ctx.shadowColor='#2c93ff';ctx.shadowBlur=7;ctx.lineWidth=4;ctx.stroke()
    ctx.shadowBlur=0;ctx.lineWidth=1.4;ctx.strokeStyle='#ddffff';ctx.stroke()
    ctx.beginPath();ctx.moveTo(len*.39,-bend);ctx.lineTo(len*.49,-bend*1.55);ctx.lineTo(len*.55,-bend*1.4);ctx.stroke()
    ctx.restore()
  }
  function tick(now: number) {
    const {point, angle:landingAngle} = landing(now)
    const end = {x:point.x+scrollOffset.x, y:point.y+scrollOffset.y}
    if (deskArt) {
      const elapsed = now-began
      if (opening) sky.style.opacity = String(1-beat(elapsed,deskArt.impactAt,deskArt.impactAt+755))
      deskArt.draw(elapsed,end,landingAngle)
      if (elapsed >= deskArt.duration) finish()
      else frame=requestAnimationFrame(tick)
      return
    }
    const t=(now-began)*(opening ? 1.18 : 1)
    const load=beat(t,15,250), flick=beat(t,260,408)
    const move=beat(t,535,1160), settle=beat(t,610,1120)
    const turn=load*(1-flick), drive=flick*(1-settle)
    // The live guide is already hovering behind the film. Match its position,
    // angle and velocity as the flight arc eases into the final frames.
    const roll=mix(startAngle,landingAngle,move)+12*turn-14*drive-8*Math.sin(move*Math.PI)
    const gx=mix(start.x,end.x,move)+5*turn-4*drive
    const gy=mix(start.y,end.y,move)-18*Math.sin(move*Math.PI)+3*turn
    ghost.style.transform='translate('+(gx-size/2)+'px,'+(gy-size/2)+'px) rotate('+roll+'deg)'
    actor.pose(-30*Math.sin(move*Math.PI)-13*drive,10*drive+9*turn,7*drive, .34*beat(t,0,135)*(1-settle),.6*drive+.22*turn)
    const hand={x:readyPose.x-37*turn+126*drive,y:readyPose.y-139*turn-19*drive}
    actor.hold(hand,16*turn+6*drive)
    const target = opening ? square : capturePoint
    const gripMatrix=kdsArtMatrix(gx,gy,size,roll,1,-1).translateSelf(hand.x,hand.y)
    const aimPt=new DOMPoint(target.x,target.y).matrixTransform(gripMatrix.inverse())
    const angle=Math.atan2(aimPt.x,-aimPt.y)*180/Math.PI
    const aim=angle+360*Math.round((360-angle)/360)
    const wandAngle=mix(mix(mix(albumWandAngle,318,load),aim,flick),albumWandAngle+360,settle)
    actor.wand.setAttribute('transform','rotate('+wandAngle+')')
    const tip=new DOMPoint(0,-218).matrixTransform(gripMatrix.rotateSelf(wandAngle))
    const hit=beat(t,400,500), unfold=1-(1-beat(t,516,935))**2
    ctx.clearRect(0,0,width,height)
    sky.style.opacity = String(1-beat(t,500,opening ? 720 : 915))
    if (opening) {
      const dx=square.x-(bounds.left+bounds.width*street.x), dy=square.y-(bounds.top+bounds.height*street.y)
      const k=1-unfold
      const px=badge.width*.083
      const inset=[bounds.height*street.y-px,bounds.width*(1-street.x)-px,bounds.height*(1-street.y)-px,bounds.width*street.x-px]
      screen.style.clipPath=t<500?'inset(50%)':'inset('+inset.map(value=>Math.max(0,value*k)+'px').join(' ')+')'
      const kick = Math.sin(Math.PI*beat(t,516,715))
      const check = Math.sin(Math.PI*beat(t,715,945))
      screen.style.transform='translate('+(dx*k-5*kick)+'px,'+(dy*k+3*kick)+'px) skewX('+(-3*kick+.8*check)+'deg)'
      // Short ink strokes lead the two corners as the opening accelerates.
      if (kick > 0) {
        ctx.save()
        ctx.globalAlpha=kick*.85;ctx.strokeStyle='#a5e7ff';ctx.lineWidth=1.7
        for (const side of [-1,1]) {
          const edgeX=mix(square.x,side<0?bounds.left:bounds.right,unfold)
          const edgeY=mix(square.y,side<0?bounds.bottom:bounds.top,unfold)
          ctx.beginPath();ctx.moveTo(edgeX-side*16*kick,edgeY+side*2)
          ctx.lineTo(edgeX+side*8*kick,edgeY);ctx.stroke()
        }
        ctx.restore()
      }
      frozen.style.opacity=String(1-beat(t,500,700))
      thumb.style.transform='rotate('+(-6*Math.sin(Math.PI*beat(t,500,690)))+'deg)'
      details.style.opacity=String(beat(t,740,1030))
    } else {
      if (captions) {
        captions.style.opacity = String(1-beat(t,485,715))
        captions.style.transform = 'translateY('+(-6*beat(t,485,715))+'px)'
      }
      // Close a viewfinder on a detail of the held photograph. Its pixels
      // stay registered until the last square leaves the frame.
      const close = beat(t,587,780)
      const radius = mix(10,badge.width*.083,close)
      const halfW = mix(bounds.width/2,radius,close)
      const halfH = mix(bounds.height/2,radius,close)
      frozen.style.clipPath = 'inset('+(bounds.height/2-halfH)+'px '+(bounds.width/2-halfW)+'px)'
      if (t>=500 && t<780) {
        ctx.save()
        ctx.globalAlpha=beat(t,500,572)
        ctx.strokeStyle='#b9edff';ctx.lineWidth=2
        const reach = mix(13,4,close)
        for (const x of [-1,1]) for (const y of [-1,1]) {
          ctx.beginPath()
          const px=capturePoint.x+x*halfW, py=capturePoint.y+y*halfH
          ctx.moveTo(px-x*reach,py);ctx.lineTo(px,py);ctx.lineTo(px,py-y*reach);ctx.stroke()
        }
        ctx.restore()
      }
      if (t>=780) {
        frozen.style.visibility='hidden'
        const intake=beat(t,780,960), send=beat(t,980,1170)
        if (!caughtAt && intake===1) caughtAt={x:tip.x,y:tip.y}
        const origin=caughtAt ?? capturePoint
        const fly=caughtAt ? send : intake
        const dest=caughtAt ? square : tip
        const pointAt=(u:number)=>({x:mix(origin.x,dest.x,u), y:mix(origin.y,dest.y,u)-Math.sin(Math.PI*u)*size*.35})
        const point=pointAt(fly), trail=pointAt(Math.max(0,fly-.13))
        if (send<1) {
          ctx.save()
          ctx.strokeStyle='#8ad8ff';ctx.lineWidth=2;ctx.beginPath()
          ctx.moveTo(trail.x,trail.y);ctx.lineTo(point.x,point.y);ctx.stroke()
          ctx.translate(point.x,point.y);ctx.rotate(Math.sin(Math.PI*fly)*.7)
          ctx.fillStyle='#628fff';ctx.shadowBlur=7;ctx.shadowColor='#419aff'
          ctx.fillRect(-radius,-radius,2*radius,2*radius);ctx.restore()
        }
      }
      details.style.opacity=String(beat(t,825,1050))
    }
    if (opening) {
      if(t>=400&&t<650) stroke(tip,target,hit,t,1-beat(t,506,650))
    } else if (t>=400 && t<705) {
      const head = {x:mix(tip.x,target.x,hit), y:mix(tip.y,target.y,hit)}
      drawKdsBolt(ctx,tip,head,1-beat(t,526,596),t/1000,3)
      if (t>=500) {
        // Short leaders break out of the hit, turn toward the frame corners,
        // then contract into the four viewfinder marks.
        const reach = beat(t,500,630), tail = beat(t,531,651)
        const close = beat(t,587,780)
        const halfW = mix(bounds.width/2,badge.width*.083,close)
        const halfH = mix(bounds.height/2,badge.width*.083,close)
        for (const x of [-1,1]) for (const y of [-1,1]) {
          const corner = {x:target.x+x*halfW, y:target.y+y*halfH}
          drawKdsBolt(ctx, {x:mix(target.x,corner.x,tail), y:mix(target.y,corner.y,tail)},
            {x:mix(target.x,corner.x,reach), y:mix(target.y,corner.y,reach)}, .86*(1-tail),t/1000,5+x+2*y)
        }
        const burst = beat(t,500,670)
        const span = Math.min(26,bounds.height*.14)*Math.sin(Math.PI*Math.sqrt(burst))
        ctx.save()
        ctx.translate(target.x,target.y)
        ctx.rotate(-.21)
        ctx.beginPath()
        for (let i=0;i<16;i++) {
          const a=i*Math.PI/8, r=span*(i%2 ? .16 : i%4 ? .53 : 1)
          const x=Math.cos(a)*r, y=Math.sin(a)*r
          if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y)
        }
        ctx.closePath()
        ctx.shadowColor='#168fff';ctx.shadowBlur=7
        ctx.fillStyle='#d9ffff';ctx.fill()
        ctx.restore()
      }
    }
    const spark=beat(t,opening?500:1160,opening?715:1320)
    if(spark>0&&spark<1){
      ctx.save();ctx.translate(square.x,square.y);ctx.strokeStyle='#a9eeff';ctx.lineWidth=2*(1-spark)+.3
      for(let i=0;i<7;i++){
        const a=i*.898+.3, r=(5+spark*18)*(i%2?.75:1)
        ctx.beginPath();ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);ctx.lineTo(Math.cos(a)*(r+10*(1-spark)),Math.sin(a)*(r+10*(1-spark)));ctx.stroke()
      }
      ctx.restore()
    }
    if(t>=(opening ? 1170 : 1320)) finish(); else frame=requestAnimationFrame(tick)
  }
  window.addEventListener('resize',finish,{once:true})
  window.addEventListener('scroll',readScroll,{passive:true})
  tick(began)
  return finish
}
