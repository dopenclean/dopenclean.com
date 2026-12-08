import { effectPixelRatio } from './draw-frames'
import { goldSlash, goldWater, nibLight } from './gold-wave'
import { albumWandAngle, readyPose } from './wand-poses'

const mix = (a:number,b:number,u:number) => a+(b-a)*u
function ease(ms:number, from:number, to:number) {
  const u=Math.min(1,Math.max(0,(ms-from)/(to-from)))
  return u*u*(3-2*u)
}

// The wrist follows the shoulder. Coordinates are in the ghost's original
// 512-unit drawing, before the album mirrors it to face the stamp.
export function castGoldTide(source:HTMLElement, guide:HTMLElement, opening:boolean,
  changeSheet:()=>unknown, done:()=>void) {
  if (!opening && source.getBoundingClientRect().bottom<0) window.scrollTo(0,0)
  const page=guide.closest('main')!
  const rect=source.getBoundingClientRect()
  const logo=source.querySelector('.stamp-logo')!.getBoundingClientRect()
  const hit=new DOMPoint(logo.x+logo.width*.54,logo.y+logo.height*.48)
  const box=guide.getBoundingClientRect()
  const width=parseFloat(getComputedStyle(guide).width)
  const cx=box.left+box.width/2, cy=box.top+box.height/2
  const layer=document.createElement('div')
  layer.className='stamp-action helperTypography'
  layer.setAttribute('aria-hidden','true')
  const actor=guide.cloneNode(true) as HTMLElement
  actor.classList.add('he-caster')
  Object.assign(actor.style,{position:'absolute',left:(cx-width/2)+'px',top:(cy-width/2)+'px',
    width:width+'px',height:width+'px',transformOrigin:'center'})
  actor.style.setProperty('--album-facing','-1')
  const hem=actor.querySelector('img')!.cloneNode(false) as HTMLImageElement
  hem.className='he-cast-hem'
  actor.insertBefore(hem,actor.querySelector('svg'))
  const grip=actor.querySelector<SVGGElement>('svg > g[transform]')!
  const wand=grip.querySelector('g')!
  const arm=actor.querySelector('path[data-throw-arm]')!
  const shoulder=actor.querySelector<SVGPathElement>('g[data-throw-arm] path[fill="none"]')!
  shoulder.style.display='inline'
  const fold=actor.querySelector<SVGPathElement>('[data-sleeve-fold]')!
  const ink=document.createElement('canvas')
  ink.className='stitch-ink'
  const dpr=effectPixelRatio(2)
  const viewport={width:innerWidth,height:innerHeight}
  ink.width=Math.ceil(viewport.width*dpr)
  ink.height=Math.ceil(viewport.height*dpr)
  const ctx=ink.getContext('2d')!
  ctx.scale(dpr,dpr)
  layer.append(actor,ink)
  document.body.append(layer)
  page.inert=true
  guide.style.visibility='hidden'

  function offset(x:number,y:number,roll:number) {
    const rad=roll*Math.PI/180, scale=width/512
    return new DOMPoint((-x*Math.cos(rad)-y*Math.sin(rad))*scale,
      (-x*Math.sin(rad)+y*Math.cos(rad))*scale)
  }
  function nib(x:number,y:number,angle:number,roll:number) {
    const rad=angle*Math.PI/180
    return offset(x-256+218*Math.sin(rad),y-256-218*Math.cos(rad),roll)
  }
  const radians=Math.PI/180
  const gripAtRelease=offset(296-256,292-256,-12)
  const span=Math.hypot(hit.x-cx,hit.y-cy)
  const bend=new DOMPoint(mix(cx,hit.x,.43), Math.max(12,mix(cy,hit.y,.46)
    +(opening ? -1 : 1)*Math.min(74,span*.25)))
  const dx=bend.x-(cx-width*.13+gripAtRelease.x), dy=bend.y-(cy+width*.035+gripAtRelease.y)
  const aim=Math.atan2(-(dx*Math.cos(-12*radians)+dy*Math.sin(-12*radians)),
    dx*Math.sin(-12*radians)-dy*Math.cos(-12*radians))/radians
  const releasedNib=nib(296,292,aim,-12)
  const launch=new DOMPoint(cx-width*.13+releasedNib.x,cy+width*.035+releasedNib.y)
  const windupMs=opening ? 190 : 205
  const swingStart=windupMs+46
  const release=swingStart+74
  const impact=release+(opening ? 247 : 275)
  // Use the original post-impact wave clock for each direction.
  const waveMs=opening ? 2530 : 2130
  let changed=false, frame=0, finished=false
  let entry:DOMPoint|undefined
  const started=performance.now()
  function cleanup() {
    if (finished) return
    finished=true
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',finish)
    source.removeAttribute('data-rippling')
    guide.style.removeProperty('visibility')
    page.inert=false
    layer.remove()
  }
  function finish() {
    if (!changed) changeSheet()
    cleanup()
    done()
  }
  function draw(now:number) {
    const ms=Math.max(0,now-started)
    const tide=.34+(ms-impact)/waveMs
    ctx.clearRect(0,0,viewport.width,viewport.height)
    if (tide>=.57 && !changed) {
      changed=true
      source.removeAttribute('data-rippling')
      changeSheet()
      actor.hidden=true
      guide.style.removeProperty('visibility')
    }
    // Read the landing point after the ledger layout has been painted.
    if (opening && changed && !entry && tide>.8) {
      const mark=page.querySelector('.he-entry')?.getBoundingClientRect()
      if (mark) entry=new DOMPoint(mark.x+mark.width/2,mark.y+mark.height/2)
    }
    if (!changed) {
      const wind=ease(ms,0,windupMs)
      const drive=ease(ms,swingStart,release), wrist=ease(ms,release-57,release)
      const loaded=wind*(1-drive)
      const follow=ease(ms,release+13,release+118)
      const recover=ease(ms,impact-4,impact+225)
      const reach=drive*(1-.52*follow)*(1-recover)
      const x=readyPose.x-(opening?41:32)*loaded+146*reach
      const y=readyPose.y+(opening?-103:38)*loaded-55*reach
      const angle=mix(mix(mix(albumWandAngle,opening?-34:204,wind),aim,wrist)
        +(opening?24:-26)*follow,albumWandAngle,recover)
      const roll=6+(opening?15:-11)*loaded-18*reach
      const tx=width*(.075*loaded-.13*reach)
      const ty=width*((opening?-.055:.07)*loaded+.035*reach)
      const drag=(opening?9:-8)*loaded-16*ease(ms,release-36,release+29)*(1-ease(ms,release+43,impact))
      const action=wind*(1-recover)
      const tipOffset=nib(x,y,angle,roll)
      const tip=new DOMPoint(cx+tx+tipOffset.x,cy+ty+tipOffset.y)
      actor.style.transform=`translate(${tx}px,${ty}px) rotate(${roll}deg)`
      hem.style.transform=`scaleX(-1) skewX(${drag}deg)`
      const ax=x-readyPose.x, ay=y-readyPose.y
      arm.setAttribute('d',`M173 264Q${158+ax*.33} ${320+ay*.25} ${x-3} ${y-26}c-14 1-24 13-23 25c1 15 12 26 27 26q16 0 24-19Q${194+ax*.38} ${341+ay*.32} 205 326`)
      grip.setAttribute('transform',`translate(${x} ${y})`)
      wand.setAttribute('transform',`rotate(${angle})`)
      shoulder.style.opacity=String(action)
      fold.style.opacity=String(1-action)
      const charge=ease(ms,10,release*.60)*(1-ease(ms,release-32,release+45))
      nibLight(ctx,tip,charge,ms/390)
      goldSlash(ctx,launch,bend,hit,ms,release,impact,opening)
      if (ms>=impact && !source.hasAttribute('data-rippling')) source.setAttribute('data-rippling','')
    }
    goldWater(ctx,hit,tide,rect,opening,viewport,entry)
    if (tide>=1) finish()
    else frame=requestAnimationFrame(draw)
  }
  window.addEventListener('resize',finish)
  draw(started)
  return cleanup
}
