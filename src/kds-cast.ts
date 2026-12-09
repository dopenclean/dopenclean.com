import { effectPixelRatio } from './draw-frames'
import { drawKdsBody, kdsArtMatrix } from './kds-body'
import { drawKdsBolt } from './kds-discharge'
import { kdsInkEcho } from './project-motion'
import { takeAlbumDust } from './album-dust'
import { bayReveal } from './kds-bay-reveal'
import { albumWandAngle, readyPose } from './wand-poses'

type Point = { x: number; y: number }
const mix = (a:number,b:number,u:number) => a+(b-a)*u
function phase(t:number,a:number,b:number) {
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const midpoint = (r:DOMRect):Point => ({x:r.left+r.width/2,y:r.top+r.height/2})

function snapshot(node:HTMLElement, content?:HTMLElement) {
  const rect=node.getBoundingClientRect()
  const clone=node.cloneNode(!content) as HTMLElement
  if (content) clone.append(content.cloneNode(true))
  Object.assign(clone.style,{position:'absolute',margin:'0',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
  return {clone,rect}
}

export function kdsCast(source:HTMLElement,guide:HTMLElement,opening:boolean,
  change:()=>unknown,done:()=>void) {
  const main=guide.closest('main')!
  const paper=guide.parentElement!.querySelector<HTMLElement>('.project-paper')!
  const captureAlbum=()=>({
    sheet:snapshot(paper), ghost:snapshot(guide), guideWidth:guide.offsetWidth,
    stamp:paper.querySelector<HTMLElement>('.stamp-kds-online-shop .stamp-logo')!.getBoundingClientRect(),
  })
  const captureSplit=()=>({
    sheet:snapshot(paper,paper.querySelector<HTMLElement>('.kds-split')!),ghost:guide.getBoundingClientRect(),guideWidth:guide.offsetWidth,
    logos:Array.from(paper.querySelectorAll<HTMLImageElement>('.kds-pair img'),img=>({rect:img.getBoundingClientRect(),src:img.src})),
  })
  const albumBefore=opening ? captureAlbum() : undefined
  const attachDust=albumBefore && takeAlbumDust(paper,albumBefore.sheet.rect,midpoint(albumBefore.stamp))
  const splitBefore=opening ? undefined : captureSplit()
  change()
  const album=albumBefore ?? captureAlbum()
  const split=splitBefore ?? captureSplit()
  const layer=document.createElement('div')
  layer.className='kds-film helperTypography'
  layer.setAttribute('aria-hidden','true')
  const daylight=document.createElement('div')
  Object.assign(daylight.style,{inset:'0',background:'var(--page-background)'})
  const ghost=album.ghost.clone
  const albumLogo=album.sheet.clone.querySelector<HTMLElement>('.stamp-kds-online-shop .stamp-logo')!
  albumLogo.style.visibility='hidden'
  split.sheet.clone.querySelectorAll<HTMLElement>('.kds-pair img').forEach(img => { img.style.visibility='hidden' })
  const destinations=split.logos.map(({src,rect})=>{
    const img=new Image()
    img.src=src
    img.className='kds-token'
    Object.assign(img.style,{left:'0',top:'0',width:rect.width+'px',height:rect.width+'px'})
    return img
  })
  const canvas=document.createElement('canvas')
  const ratio=effectPixelRatio(2)
  const width=innerWidth, height=innerHeight
  canvas.width=width*ratio
  canvas.height=height*ratio
  const ctx=canvas.getContext('2d')!
  ctx.scale(ratio,ratio)
  layer.append(daylight,album.sheet.clone,split.sheet.clone,...destinations,canvas,ghost)
  document.body.append(layer)
  main.inert=true
  const previousVisibility=main.style.visibility
  main.style.visibility='hidden'
  const start=midpoint(album.stamp), perch={x:split.sheet.rect.left+split.sheet.rect.width/2,y:split.logos[0].rect.top-32}
  const origin=midpoint(album.ghost.rect), destination=midpoint(split.ghost)
  // DOMRects include the idle tilt. Use the original artwork dimensions and
  // place its centre on the flight arc so the first and last frames register.
  const size=split.guideWidth
  const albumScale=album.guideWidth/size
  Object.assign(ghost.style,{left:'0',top:'0',right:'auto',width:size+'px',height:size+'px',transformOrigin:'center'})
  const art=ghost.querySelector('svg')!
  const actor=drawKdsBody(art)
  const wand=actor.wand
  function place(x:number,y:number,roll:number,scale=1) {
    ghost.style.transform=`translate(${x-size/2}px,${y-size/2}px) rotate(${roll}deg) scale(${scale})`
    return kdsArtMatrix(x,y,size,roll,scale,-1)
  }
  function arc(a:Point,b:Point,u:number,height:number) {
    return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-4*u*(1-u)*height}
  }
  function aimAt(point:Point, gripMatrix:DOMMatrix) {
    const local=new DOMPoint(point.x,point.y).matrixTransform(gripMatrix.inverse())
    const angle=Math.atan2(local.x,-local.y)*180/Math.PI
    return angle + 360*Math.round((465-angle)/360)
  }
  const nib=new DOMPoint(0,-218)
  const disperse=attachDust?.(album.sheet.clone)
  const revealBay=opening ? bayReveal(daylight,start) : undefined
  const duration=5.45
  const firstRelease=1.04
  const stampContact=firstRelease+.16
  let frame=0,closed=false
  const began=performance.now()
  const reveals:Animation[]=[]
  if(!opening) {
    const x=start.x-album.sheet.rect.left, y=start.y-album.sheet.rect.top
    const radius=Math.hypot(album.sheet.rect.width,album.sheet.rect.height)
    const reveal={delay:1360,duration:560,easing:'cubic-bezier(.333333,0,.666667,1)',fill:'both'} as const
    reveals.push(daylight.animate([{opacity:0},{opacity:1}],reveal),
      album.sheet.clone.animate([
        {opacity:0,clipPath:`circle(0px at ${x}px ${y}px)`},
        {opacity:1,clipPath:`circle(${radius}px at ${x}px ${y}px)`},
      ],reveal))
  }
  function cleanup(){
    if(closed)return
    closed=true;cancelAnimationFrame(frame);layer.remove();main.inert=false
    for(const anim of reveals) anim.cancel()
    main.style.visibility=previousVisibility
    window.removeEventListener('resize',finish)
  }
  function finish(){cleanup();done()}
  if(!opening) art.querySelector('.kds-eyes')!.classList.add('kds-return-eyes')
  let intake:Point|undefined
  function recall(now:number) {
    const t=(now-began)/1000
    const merge=1.02, travelTime=.84
    const age=Math.max(0,t-merge)
    const hook=phase(t,.18,.52), gather=phase(t,.40,merge)
    ctx.clearRect(0,0,width,height)
    split.sheet.clone.style.opacity=String(1-hook)
    ghost.style.setProperty('--kds-power','1')
    const pull=phase(t,.04,.40)
    const anticipation=Math.sin(Math.PI*phase(Math.min(t,merge),.86,1.19))
    const held={x:destination.x-5*anticipation,y:destination.y+size*.06*pull+4*anticipation}
    const raised={x:109,y:111}
    let tip: Point = intake ?? held
    if(!intake){
      const matrix=place(held.x,held.y,6-9*pull)
      actor.pose(-14*pull,8*pull,0,0,.4*pull)
      const hand={x:mix(readyPose.x,raised.x,pull),y:mix(readyPose.y,raised.y,pull)}
      const angle=mix(albumWandAngle-360,-32,pull)
      actor.hold(hand,12*pull)
      wand.setAttribute('transform',`rotate(${angle})`)
      tip=nib.matrixTransform(matrix.translateSelf(hand.x,hand.y).rotateSelf(angle))
      if(t>=merge) intake=tip
    }
    let seal:Point=intake??tip
    const release=phase(age,travelTime,travelTime+.19)
    if(intake){
      // The stamp pays out a little line before it takes Ghost's weight.
      // Sample its arc again on a delay to carry the shoulder behind the hand.
      const launchPoint=intake
      const clearance=Math.max(0,width-Math.max(start.x,launchPoint.x)-size*.48)
      const lead=Math.min(size*.76,clearance)
      const flight=(u:number)=>{
        const p=arc(launchPoint,start,u,Math.min(size*.72,Math.max(0,launchPoint.y-size*.36)))
        p.x+=4*u*(1-u)*lead
        return p
      }
      const launch=Math.min(1,age/travelTime)
      seal=flight(1-(1-launch)**1.45)
      const tow=phase(age,.13,travelTime)
      const handTug=phase(age,.064,.22)
      const settle=phase(age,travelTime,travelTime+.39)
      const follow=flight(tow)
      const crest={x:Math.min(origin.x+size*.065,width-size*.48),y:origin.y-Math.min(size*.14,Math.max(0,origin.y-size*.52))}
      // Sweep from behind the moving K to above its slot; the K seats at the crest.
      const offsetX=mix(held.x-intake.x,crest.x-start.x,tow)-(size*.26+lead*.58)*Math.sin(Math.PI*tow)
      const offsetY=mix(held.y-intake.y,crest.y-start.y,tow)
      const bank=Math.sin(Math.PI*phase(age,.11,travelTime+.10))
      const drag=Math.sin(Math.PI*phase(age,.18,travelTime+.14))
      const hemSwing=Math.sin(Math.PI*phase(age,travelTime-.08,travelTime+.41))
      const matrix=place(mix(follow.x+offsetX,origin.x,settle),mix(follow.y+offsetY,origin.y,settle),
        mix(-3,6,settle)+34*bank-7*hemSwing,mix(1,albumScale,tow))
      actor.pose(-14*(1-handTug)+95*drag-27*hemSwing,8*(1-handTug)+30*drag,
        10*drag-12*hemSwing,handTug*(1-settle),.40*(1-settle)+.50*bank)
      const local=new DOMPoint(seal.x,seal.y).matrixTransform(matrix.inverse())
      const dx=local.x-188, dy=local.y-292, distance=Math.max(1,Math.hypot(dx,dy))
      const reach=160
      const hand={
        x:mix(mix(raised.x,188+reach*dx/distance,handTug),readyPose.x,settle),
        y:mix(mix(raised.y,292+reach*dy/distance,handTug),readyPose.y,settle),
      }
      actor.hold(hand,12*(1-handTug)+8*bank)
      const angle=Math.atan2(dx,-dy)*180/Math.PI
      const bearing=angle-360*Math.round((angle+115)/360)
      const rotation=mix(mix(-32,bearing,handTug),albumWandAngle-360,settle)
      wand.setAttribute('transform',`rotate(${rotation})`)
      tip=nib.matrixTransform(matrix.translateSelf(hand.x,hand.y).rotateSelf(rotation))
    }
    const badgeWidth=Math.min(album.stamp.width,album.stamp.height)
    const growing=.55*phase(age,0,.16)+.45*phase(age,.10,.46)
    const seat=Math.sin(Math.PI*phase(age,travelTime-.035,travelTime+.13))
    destinations.forEach((img,i)=>{
      const r=split.logos[i].rect,p=midpoint(r),side=i?1:-1
      const swing=Math.sin(Math.PI*gather)
      const x=mix(p.x,seal.x,gather)+side*18*swing
      const y=mix(p.y,seal.y,gather)+side*35*swing
      const size=mix(mix(r.width,10,gather),badgeWidth,growing)
      Object.assign(img.style,{opacity:String(i?1-phase(t,.82,merge):1),transform:`translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${side*22*swing}deg) scale(${size/r.width*(1+.07*seat)},${size/r.width*(1-.07*seat)})`})
      const tension=hook*(1-phase(t,.89,1.14))
      drawKdsBolt(ctx,tip,{x,y},tension,t,3+i)
      if(tension>0 && gather<.98){
        const stream=(t*3.4+i*.48)%1
        const trail=Math.max(0,stream-.14)
        drawKdsBolt(ctx,{x:mix(x,tip.x,trail),y:mix(y,tip.y,trail)},
          {x:mix(x,tip.x,stream),y:mix(y,tip.y,stream)},tension,t,11+i)
      }
    })
    if(intake && age>0 && release<1){
      // Pin the changing forks to the near edge until the badge seats.
      const dx=tip.x-seal.x,dy=tip.y-seal.y
      const edge=Math.min(1,mix(10,badgeWidth,growing)*.49/Math.max(1,Math.abs(dx),Math.abs(dy)))
      const end={x:mix(seal.x+dx*edge,tip.x,release),y:mix(seal.y+dy*edge,tip.y,release)}
      drawKdsBolt(ctx,tip,end,1-release,t,3)
    }
    if(seat>0){
      ctx.save();ctx.translate(start.x,start.y)
      ctx.strokeStyle='#3aabdf';ctx.lineWidth=1.6;ctx.lineCap='round'
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI*.5)
        const corner=badgeWidth*.52
        ctx.beginPath();ctx.moveTo(corner,corner);ctx.lineTo(corner+6*seat,corner+4*seat);ctx.stroke()
      }
      ctx.restore()
    }
    if(age>=travelTime+.42)finish()
    else frame=requestAnimationFrame(recall)
  }
  function render(now:number){
    const elapsed=(now-began)/1000 * 1.68
    const t=Math.min(duration,elapsed)
    const night=phase(t,stampContact,stampContact+.45)
    const carry=phase(t,1.30,2.82),separation=Math.max(0,Math.min(1,(t-4.21)/.88))
    const fork=1-(1-separation)**3+Math.sin(Math.PI*separation)*.12
    const travel=phase(t,1.56,3.19), drift=phase(t,4.51,5.45)
    const flank=Math.min(width*.17,115)
    const castingSpot={x:destination.x+flank,y:destination.y-5}
    const approach=arc(origin,castingSpot,travel,35)
    // Meet the live hover exactly while its last drawing continues to drift.
    const hover=drift>0 ? midpoint(guide.getBoundingClientRect()) : destination
    const pos=arc(approach,hover,drift,14)
    const first=t<2.86
    const release=first?firstRelease:4.15
    const clock=t-release
    const raise=phase(clock,-.95,-.48), drive=phase(clock,-.34,-.025)
    const wrist=phase(clock,-.22,0), recover=phase(clock,.17,.87)
    const load=raise*(1-drive)
    const torso=phase(clock,-.40,-.07)*(1-phase(clock,.05,.77))
    const cloth=phase(clock,-.25,.055)*(1-phase(clock,.19,.91))
    const bank=Math.sin(Math.PI*travel), driftBank=Math.sin(Math.PI*drift)
    const beat=Math.max(0,t-2.82)
    const bounce=beat<1.10 ? Math.abs(Math.sin(beat*7.8))*Math.exp(-4.3*beat)*22 : 0
    const compress=phase(t,2.74,2.82)*(1-phase(t,2.82,3.02))
    const token={x:mix(start.x,perch.x,carry),y:mix(start.y,perch.y,carry)-48*Math.sin(Math.PI*carry)-bounce}
    const shockTime=Math.max(0,t-4.2)
    const shake=t>=4.2 ? Math.sin(shockTime*76)*Math.exp(-shockTime*8)*6 : 0
    // Shake the struck mark and paper locally. The caster keeps its own momentum.
    album.sheet.clone.style.translate=`${shake}px ${-shake*.38}px`
    const matrix=place(pos.x+size*(.055*load-.085*torso),pos.y+size*(.025*load-.022*torso),
      6+14*load-19*torso-38*bank-22*driftBank,mix(albumScale,1,travel))
    actor.pose(-80*bank-51*driftBank-34*cloth+16*load,
      33*bank+18*driftBank+10*load,9*bank-8*cloth,0,.48*load+.72*torso+.55*bank)
    // Carry the hand back outside the cheek. The elbow sweeps under the chin,
    // then the wrist cuts the last few degrees and the bolt leaves the tip.
    const guard={x:109,y:first?219:207}
    const releaseHand=first?{x:263,y:366}:{x:340,y:331}
    const hand={
      x:mix(mix(mix(readyPose.x,guard.x,raise),releaseHand.x,drive),readyPose.x,recover),
      y:mix(mix(mix(readyPose.y,guard.y,raise),releaseHand.y,drive)+51*Math.sin(Math.PI*drive),readyPose.y,recover)
    }
    actor.hold(hand,14*load+8*torso)
    const gripMatrix=matrix.translateSelf(hand.x,hand.y)
    const aim=aimAt(token,gripMatrix)
    const flick=mix(mix(albumWandAngle,326,raise),aim,wrist)
    const angle=mix(flick,albumWandAngle+360,recover)
    wand.setAttribute('transform',`rotate(${angle})`)
    const tip=new DOMPoint(0,-218).matrixTransform(gripMatrix.rotate(angle))
    revealBay?.(t-stampContact)
    split.sheet.clone.style.opacity=String(phase(t,4.70,5.25))
    destinations.forEach((img,i)=>{
      const dest=split.logos[i].rect,p=midpoint(dest)
      const x=mix(token.x,p.x,fork),y=mix(token.y,p.y,fork)-Math.sin(Math.PI*fork)*(i?18:25)
      const size=mix(mix(Math.min(album.stamp.width,album.stamp.height),58,carry),dest.width,fork)
      const recoil=Math.sin(Math.PI*separation)*(i?1:-1)
      img.style.transform=`translate3d(${x+shake}px,${y-shake*.38}px,0) translate(-50%,-50%) rotate(${recoil*12}deg) scale(${size/dest.width*(1+.10*Math.abs(recoil)+.17*compress)},${size/dest.width*(1-.10*Math.abs(recoil)-.16*compress)})`
      img.style.filter=separation===1?'none':`drop-shadow(0 0 ${night*2}px rgba(113,204,255,${night*.75*(1-separation)}))`
      img.style.opacity=String(i?phase(t,4.20,4.48):1)
    })
    ctx.clearRect(0,0,width,height)
    const charge=phase(t,.54,.68)
    ghost.style.setProperty('--kds-power',String(charge))
    disperse?.(ctx,t-stampContact)
    const fracture = (t-stampContact)/.42
    if (fracture>0 && fracture<1) {
      const slope=Math.min(.91,width/height*.84)
      const span=Math.min(album.sheet.rect.width*.31,115)
      const head=Math.sqrt(fracture)*span
      const tail=fracture*fracture*span
      for (const side of [-1,1]) {
        drawKdsBolt(ctx,{x:start.x+side*slope*tail,y:start.y-side*tail},
          {x:start.x+side*slope*head,y:start.y-side*head},1-fracture,t,side+4)
      }
    }
    ctx.globalAlpha=1
    const current=phase(t,stampContact,stampContact+.12)*(1-phase(t,3.56,3.98))
    if(current>0){
      const size=mix(Math.min(album.stamp.width,album.stamp.height),58,carry)
      // Delayed impressions retrace the launch arc and converge on the settled ink.
      ctx.save()
      ctx.beginPath()
      ctx.rect(0,0,width,height)
      ctx.rect(token.x-size*.5,token.y-size*.5,size,size)
      ctx.clip('evenodd')
      for(let i=kdsInkEcho.naturalWidth ? 3 : 0;i>0;i--){
        const past=phase(t-i*.115,1.30,2.82)
        const x=mix(start.x,perch.x,past),y=mix(start.y,perch.y,past)-48*Math.sin(Math.PI*past)
        const pastSize=mix(Math.min(album.stamp.width,album.stamp.height),58,past)
        ctx.globalAlpha=current*(.70-.15*i)
        ctx.drawImage(kdsInkEcho,x-pastSize/2,y-pastSize/2,pastSize,pastSize)
      }
      ctx.restore()
      if(kdsInkEcho.naturalWidth && beat>0 && beat<.40){
        ctx.globalAlpha=.7*(1-beat/.40)
        ctx.drawImage(kdsInkEcho,token.x-size/2,token.y-size/2,size,size)
        ctx.globalAlpha=1
      }
      if(beat>0 && beat<.56){
        ctx.save();ctx.translate(perch.x,perch.y+28);ctx.scale(1,.22)
        ctx.strokeStyle='#94edff';ctx.globalAlpha=1-beat/.56
        ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,15+beat*90,0,Math.PI*2);ctx.stroke();ctx.restore()
      }
    }
    if(t>firstRelease && t<1.51){
      const flight=phase(t,firstRelease,stampContact)
      const dx=tip.x-token.x, dy=tip.y-token.y
      const halfBadge=Math.min(album.stamp.width,album.stamp.height)/2
      const edge=Math.min(1,halfBadge/Math.max(1,Math.abs(dx),Math.abs(dy)))
      const inset=edge*(1-phase(t,stampContact,stampContact+.08))
      const head={x:mix(tip.x,token.x+inset*dx,flight),y:mix(tip.y,token.y+inset*dy,flight)}
      drawKdsBolt(ctx,tip,head,1-phase(t,1.27,1.51),t,7)
    }
    const strike=phase(t,4.15,4.20)*(1-phase(t,4.36,4.65))
    drawKdsBolt(ctx,tip,token,strike,t,2)
    if(strike>0){
      const span=Math.min(width*.24,145)
      const bend=Math.sin(Math.PI*phase(t,4.02,4.37))
      const elbow={x:mix(tip.x,token.x,.54)+span*.22*bend,y:mix(tip.y,token.y,.54)-span*.46*bend}
      drawKdsBolt(ctx,tip,elbow,strike*.75,t,5)
      drawKdsBolt(ctx,elbow,token,strike*.75,t,6)
      const burst=phase(t,4.19,4.75)
      for(let i=0;i<7;i++){
        const angle=i*Math.PI*2/7+.21
        drawKdsBolt(ctx,token,{x:token.x+Math.cos(angle)*span*burst,y:token.y+Math.sin(angle)*span*.72*burst},Math.sin(Math.PI*burst)*.88,t,i+23)
      }
    }
    const shock=phase(t,4.19,4.83)
    if(shock>0 && shock<1){
      const radius=Math.min(135,width*.26)*(1-(1-shock)**3)
      ctx.save();ctx.translate(token.x,token.y)
      for(let i=0;i<12;i++){
        const angle=i*2.4+.27, reach=radius*(.68+.42*Math.abs(Math.sin(i*8)))
        ctx.save();ctx.rotate(angle);ctx.translate(reach,0)
        ctx.fillStyle=i%3?'#54d9ff':'#e3ffff'
        ctx.beginPath();ctx.moveTo(19*(1-shock),0);ctx.lineTo(-17*(1-shock),3*(1-shock));ctx.lineTo(-9*(1-shock),-2*(1-shock));ctx.fill()
        ctx.restore()
      }
      ctx.scale(1,.45)
      ctx.strokeStyle='#84e5ff';ctx.lineWidth=6*(1-shock)
      ctx.globalAlpha=1-shock;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke()
      ctx.restore()
      for(let i=0;i<14;i++){
        const side=i%2?1:-1, weight=.36+(i%7)/9
        const x=token.x+side*radius*weight,y=token.y+radius*.24-42*Math.sin(Math.PI*shock+i*.12)*weight
        const r=(5+i%5)*Math.sin(Math.PI*shock)
        ctx.fillStyle=i%3?'#2e386b':'#525b99'
        ctx.beginPath();ctx.ellipse(x,y,r*1.65,r,-side*.32,0,Math.PI*2);ctx.fill()
      }
    }
    for(const [i,{rect}] of split.logos.entries()){
      const target=midpoint(rect)
      drawKdsBolt(ctx,token,{x:mix(token.x,target.x,fork),y:mix(token.y,target.y,fork)},Math.sin(Math.PI*fork),t,i)
    }
    if(elapsed>=duration)finish()
    else frame=requestAnimationFrame(render)
  }
  window.addEventListener('resize',finish)
  if(opening) render(began)
  else recall(began)
  return cleanup
}
