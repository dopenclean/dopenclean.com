import { deskGrip, kdsArtMatrix, type drawKdsBody } from './kds-body'
import { drawKdsBolt } from './kds-discharge'
import { drawDeskOrb } from './kds-desk-orb'
import { albumWandAngle, readyPose } from './wand-poses'

type Point = { x:number; y:number }
const mix = (a:number,b:number,p:number) => a+(b-a)*p
function phase(t:number,a:number,b:number) {
  const p=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return p*p*(3-2*p)
}
const center = (r:DOMRect) => ({x:r.left+r.width/2,y:r.top+r.height/2})
const passEnd=840
const extraLead=passEnd-368

function passDeskWand(actor:ReturnType<typeof drawKdsBody>, elapsed:number, mirrored:boolean,
  windup:Point, backswing:number) {
  const offer=phase(elapsed,28,275)
  const reach=phase(elapsed,150,363)
  const release=phase(elapsed,495,710)
  const take=phase(elapsed,535,passEnd)
  const angle=mix(mix(-albumWandAngle,-90,offer),backswing-360,take)
  const handle={
    x:mix(mix(362,280,offer),windup.x,take),
    y:mix(mix(347,314,offer)-9*Math.sin(Math.PI*offer),windup.y,take)+13*Math.sin(Math.PI*take),
  }
  const axis={x:Math.sin(angle*Math.PI/180),y:-Math.cos(angle*Math.PI/180)}
  // Opposite ends of the same banded handle. The right thumb opens while
  // the shaft is still horizontal and the left fist is already closed.
  const right=elapsed<495
    ? {x:handle.x-28*axis.x*offer,y:handle.y-28*axis.y*offer}
    : {x:mix(308,375,release),y:mix(314,295,release)+8*Math.sin(Math.PI*release)}
  const left={
    x:mix(137,handle.x+29*axis.x*(1-take),reach),
    y:mix(295,handle.y+29*axis.y*(1-take),reach)+16*Math.sin(Math.PI*reach),
  }
  const leftBend=reach*(1-take)
  const rightBend=offer*(1-release)
  actor.passWand(handle,angle,mirrored,
    left,{x:left.x+mix(26,-50,leftBend),y:left.y+mix(-28,23,leftBend)},
    phase(elapsed,95,260)*(1-phase(elapsed,334,396)),
    right,{x:right.x+mix(-24,44,rightBend),y:right.y+mix(-33,22,rightBend)},
    phase(elapsed,472,541)*(1-phase(elapsed,632,795)))
}

type DeskCastScene =
  | { opening:true; screen:HTMLElement; frozen:HTMLElement; thumb:HTMLImageElement; badge:DOMRect; square:Point }
  | { opening:false; screen:HTMLElement }

export function deskCastArt(ctx:CanvasRenderingContext2D, scene:DeskCastScene, ghost:HTMLElement,
  actor:ReturnType<typeof drawKdsBody>, start:Point, size:number, startAngle:number) {
  const {opening,screen} = scene
  const width=innerWidth, height=innerHeight
  const cards = opening ? Array.from(screen.querySelectorAll<HTMLElement>('.oms-card')) : []
  const strikes = cards.map((card, i) => {
    const icon = card.querySelector('svg')!
    return {card, target:center(icon.getBoundingClientRect()), delay:i*48}
  })
  for (const card of cards) card.style.opacity='0'
  // CSS places the live perch from the gallery layout, including the narrow layout.
  const burstAt = 1780
  const duration = opening ? extraLead+burstAt+800 : 1200
  if (opening) screen.style.opacity='0'
  const nib=new DOMPoint(0,-218)
  let aperture:Animation | undefined
  let origin:Point | undefined
  function discharge(age:number, source:Point) {
    for (const {card,target,delay} of strikes) {
      const time=age-delay
      if (time<0) continue
      const dx=target.x-source.x, dy=target.y-source.y
      const flight=Math.min(235,120+Math.hypot(dx,dy)*.26)
      const lift=Math.min(48,15+Math.abs(dx)*.12)
      const point=(u:number)=>({x:source.x+dx*u, y:source.y+dy*u-4*lift*u*(1-u)})
      if (time<flight+65) {
        const head=Math.min(1,time/flight)
        const tail=Math.max(0,Math.min(1,(time-65)/flight))
        drawKdsBolt(ctx,point(tail),point(head),1-phase(time,flight,flight+65),age/1000,2+delay)
      }
      const contact=time-flight
      if (contact<0) continue
      // The bolt seats at the icon. Its impulse carries the row a few pixels
      // along the arrival direction before the label springs back into register.
      const impact=phase(contact,0,75)
      const settle=1-phase(contact,75,310)
      const kick=impact*settle
      const tilt=Math.atan2(dy+4*lift,dx)
      card.style.transform=`translate3d(${9*Math.cos(tilt)*kick}px,${9*Math.sin(tilt)*kick}px,0)`
      card.style.opacity=String(phase(contact,0,110))
      if (contact<120) {
        const flare=1-contact/120
        ctx.save()
        ctx.translate(target.x,target.y)
        ctx.fillStyle='#beefff'
        ctx.globalAlpha=flare
        ctx.beginPath()
        ctx.moveTo(0,-9*flare); ctx.lineTo(2,-2); ctx.lineTo(8*flare,0); ctx.lineTo(2,2)
        ctx.lineTo(0,9*flare); ctx.lineTo(-2,2); ctx.lineTo(-8*flare,0); ctx.lineTo(-2,-2)
        ctx.closePath(); ctx.fill(); ctx.restore()
      }
    }
  }
  return {duration, impactAt:extraLead+640, clear() {
    aperture?.cancel()
    for(const card of cards) for(const prop of ['transform','opacity']) card.style.removeProperty(prop)
  }, draw(elapsed:number, destination:Point, landingAngle:number) {
    const t=opening?Math.max(0,elapsed-extraLead):elapsed
    // At the middle drawing the eyes look straight out, the trailing hem catches up,
    // and the wand passes in front of the body.
    const turn=opening
      ? .5*(phase(elapsed,12,252)+phase(elapsed,506,passEnd))
      : 1-phase(t,650,1030)
    const front=1-Math.abs(2*turn-1)
    const move=opening?phase(t,855,1435):phase(t,390,1130)
    const wind=opening?Math.sin(Math.PI*phase(t,352,515)):Math.sin(Math.PI*phase(t,0,280))
    const aim=opening?phase(t,445,553):0
    const sweep=opening?0:phase(t,210,394)
    const lift=opening?phase(t,668,982):1-sweep
    const reach=opening?aim*(1-lift):sweep*(1-phase(t,420,710))
    const travel=Math.sin(Math.PI*move)
    const roll=wind*(opening?9:-12)-reach*(opening?8:-12)-7*travel+mix(startAngle,landingAngle,move)
    const gx=mix(start.x,destination.x,move)+wind*3+(opening?0:Math.min(42,size*.46)*travel)
    const gy=mix(start.y,destination.y,move)+(opening?9:-30)*travel+4*front
    ghost.style.setProperty('--album-facing',turn<.5?'-1':'1')
    const framing=opening?phase(elapsed,0,240)*(1-phase(elapsed,565,passEnd)):0
    ghost.style.transform=`translate(${gx-size/2}px,${gy-size/2}px) rotate(${roll}deg) scale(${1+.15*framing})`
    actor.pose(-27*travel,7*reach,6*wind,.16*wind,.36*reach)
    if(front>0) actor.turn(front)
    const hx=mix(readyPose.x+162*reach-20*wind,deskGrip.x,lift)
    const hy=mix(readyPose.y-85*reach-110*wind,deskGrip.y,lift)
    const backswing=albumWandAngle+136*wind
    let tip:DOMPoint
    if (opening && elapsed<passEnd) {
      passDeskWand(actor,elapsed,turn<.5,{x:hx,y:hy},backswing)
      return
    } else {
      const hand={x:mix(hx,256,front), y:mix(hy,350,front)}
      actor.hold(hand,4*lift+10*wind,lift,front)
      const gripMatrix=kdsArtMatrix(gx,gy,size,roll,1+.15*framing,turn<.5?-1:1)
        .translateSelf(hand.x,hand.y)
      let aimAngle=backswing
      if (opening && aim>0 && lift<1) {
        const aimPoint=new DOMPoint(scene.square.x,scene.square.y).matrixTransform(gripMatrix.inverse())
        aimAngle=Math.atan2(aimPoint.x,-aimPoint.y)*180/Math.PI
      }
      const angle=opening?mix(mix(backswing,aimAngle,aim),0,lift):
        mix(mix(-25*wind,112,sweep),albumWandAngle,phase(t,400,710))
      const rotation=mix(angle,180,front)
      actor.wand.setAttribute('transform',`rotate(${rotation})`)
      tip=nib.matrixTransform(gripMatrix.rotateSelf(rotation))
    }
    ghost.toggleAttribute('data-overhead',lift>.85)
    if (!opening) {
      // Cut through the Desk at the wrist snap. The live bay is visible in the opening.
      if(t<310) return
      if(t>=961) {
        if (!screen.hasAttribute('data-cut-complete')) {
          ctx.clearRect(0,0,width,height)
          screen.setAttribute('data-cut-complete','')
        }
        return
      }
      if (!origin) {
        origin=tip
        const top=tip.x+tip.y*.55, bottom=top-height*.55
        const span=Math.max(top,width-bottom)+48
        // Two stationary regions share a zero-width bridge along the top edge.
        const clip = (gap:number) => `polygon(0 0,${top-gap}px 0,${bottom-gap}px 100%,0 100%,0 0,100% 0,100% 100%,${bottom+gap}px 100%,${top+gap}px 0,100% 0)`
        aperture = screen.animate([{clipPath:clip(0)},{clipPath:clip(span)}],
          {delay:483,duration:478,easing:'cubic-bezier(.333333,0,.666667,1)',fill:'both'})
        aperture.currentTime=t
      }
      ctx.clearRect(0,0,width,height)
      const cut=phase(t,310,505), open=phase(t,483,961)
      const seamX=(y:number)=>origin!.x+(origin!.y-y)*.55
      const span=Math.max(seamX(0),width-seamX(height))+48
      const gap=open*span
      const top=mix(origin.y,-4,cut), bottom=mix(origin.y,height+4,cut)
      if(open<1) {
        for(const side of [-1,1]) {
          const xAt=(y:number)=>seamX(y)+gap*side
          const opacity=1-open
          ctx.beginPath();ctx.moveTo(xAt(top),top);ctx.lineTo(xAt(bottom),bottom)
          ctx.strokeStyle=`rgba(152,226,255,${opacity*.8})`;ctx.lineWidth=1.3;ctx.stroke()
          // Leaders race along the cut and leave short, broken blue edges behind them.
          const lead=side<0?top:bottom
          const tail=mix(lead,origin.y,.37*(1-open))
          drawKdsBolt(ctx,{x:xAt(tail),y:tail},{x:xAt(lead),y:lead},opacity,t/1000,4+side)
        }
        if(cut<1) drawKdsBolt(ctx,tip,origin,(1-cut)*.9,t/1000,2)
      }
      return
    }
    ctx.clearRect(0,0,width,height)
    const {frozen,thumb,badge,square} = scene
    const logoStart = center(badge)
    const hitAt=640
    frozen.style.opacity=String(1-phase(t,hitAt,935))
    screen.style.opacity=String(phase(t,1430,1600))
    const morph=phase(t,hitAt,945)
    const catchUp=phase(t,880,1285)
    const charge=phase(t,1380,burstAt)
    const burst=phase(t,burstAt,burstAt+235)
    const arc=Math.sin(Math.PI*catchUp)
    const orb={x:mix(logoStart.x,tip.x,catchUp)+14*arc,
      y:mix(logoStart.y,tip.y-badge.width*.23-9,catchUp)-30*arc}
    if(!origin && t>=burstAt) origin=orb
    if(t>=hitAt) {
      thumb.style.visibility='hidden'
      if(burst<1) {
        const contact={
          x:mix(square.x,orb.x,morph),
          y:mix(square.y,orb.y+badge.width*.17,morph),
        }
        drawKdsBolt(ctx,tip,contact,.93*(1-burst),t/1000,8)
        drawDeskOrb(ctx,thumb,origin??orb,badge.width,morph,charge,burst,t/1000)
      }
    } else if(t>=555) {
      const hit=phase(t,555,hitAt)
      drawKdsBolt(ctx,tip,{x:mix(tip.x,square.x,hit),y:mix(tip.y,square.y,hit)},1,t/1000,3)
    }
    if (origin) discharge(t-burstAt,origin)
  }}
}
