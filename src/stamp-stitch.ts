import { effectPixelRatio } from './draw-frames'
import { albumWandAngle, readyPose } from './wand-poses'

import { goldWave } from './gold-wave'

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const nibFlare = new Path2D('M18 0Q3 1 0 9Q-1 2 -8 0Q-2 -1 0 -10Q2 -2 18 0Z')
function beat(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// Drawn in wand-tip space. The collar opens across the shot and the splinters
// keep traveling along its launch angle after the wrist recoils.
function drawNibBurst(ctx: CanvasRenderingContext2D, t: number, tip: DOMPoint,
  launch: DOMPoint, direction: number, size: number) {
  const charge = beat(t, 0, .135)
  const burst = beat(t, .135, .37)
  if (charge === 0 || burst === 1) return
  ctx.save()
  ctx.translate(launch.x, launch.y)
  ctx.rotate(direction)
  ctx.scale(size, size)
  if (burst > 0) {
    ctx.strokeStyle = '#8144bc'
    ctx.lineWidth = 2 * (1 - burst)
    ctx.beginPath()
    ctx.ellipse(5 + 13 * burst, 0, 2 + 3 * burst, 5 + 11 * burst, -.13, .4, 5.65)
    ctx.stroke()
    for (const [angle, distance] of [[-2.72,18],[-1.5,23],[-.77,32],[-.31,44],[.46,36],[1.14,26],[2.47,16]]) {
      ctx.save()
      ctx.rotate(angle)
      const head = 4 + distance * burst
      const tail = head - (2 + 13 * Math.sin(Math.PI * burst)) * (1 - burst)
      ctx.beginPath()
      ctx.moveTo(head, 0)
      ctx.lineTo(tail, -2.8 * (1 - burst))
      ctx.lineTo(tail - 3 * (1 - burst), .7)
      ctx.closePath()
      ctx.fillStyle = distance > 28 ? '#722bac' : '#bb7eed'
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
  ctx.save()
  ctx.translate(tip.x,tip.y)
  ctx.rotate(direction)
  const flare = size * charge * (1 - burst) * 1.3
  ctx.scale(flare,flare)
  ctx.fillStyle = '#8e3bd0'
  ctx.fill(nibFlare)
  ctx.scale(.54,.58)
  ctx.fillStyle = '#f3d7ff'
  ctx.fill(nibFlare)
  ctx.restore()
}

export function stitchStamp(
  source: HTMLElement, guide: HTMLElement, opening: boolean,
  changeSheet: () => HTMLElement | null | undefined, onFinish: () => void,
) {
  const page = guide.closest<HTMLElement>('main')!
  const paper = source.closest<HTMLElement>('.project-paper')!
  const grip = guide.querySelector<SVGGElement>('svg > g[transform]')!
  const wand = grip.querySelector<SVGGElement>('g')!
  const start = source.getBoundingClientRect()
  const fromGuide = guide.getBoundingClientRect()
  const guideWidth = guide.offsetWidth
  const towardX = start.right - 10 - (fromGuide.left + fromGuide.width * .5)
  const towardY = start.top + 5 - (fromGuide.top + fromGuide.height * .5)
  const distance = Math.max(1, Math.hypot(towardX, towardY))
  const pullX = towardX / distance, pullY = towardY / distance
  const art = grip.ownerSVGElement!
  const arm = art.querySelector<SVGPathElement>('path[data-throw-arm]')!
  const shoulder = art.querySelector<SVGPathElement>('g[data-throw-arm] path[fill="none"]')!
  const sleeveFold = art.querySelector<SVGPathElement>('[data-sleeve-fold]')!
  const golden = source.dataset.print === 'hyper-eater'
  const copy = source.cloneNode(true) as HTMLElement
  copy.classList.add('loose-stamp', 'helperTypography')
  copy.removeAttribute('data-print')
  const eyelet = copy.querySelector<HTMLElement>('.stamp-eyelet')!
  const label = copy.querySelector<HTMLElement>('.stamp-name')!
  const initialFont = parseFloat(getComputedStyle(source.querySelector('.stamp-name')!).fontSize)
  const initialPadding = parseFloat(getComputedStyle(source).paddingTop)
  const corner = document.createElement('i')
  corner.className = 'stamp-dogear'
  copy.append(corner)
  const ink = document.createElement('canvas')
  ink.className = 'stitch-ink'
  const layer = document.createElement('div')
  layer.className = 'stamp-action'
  layer.setAttribute('aria-hidden', 'true')
  if (!golden) layer.append(copy)
  layer.append(ink)
  document.body.append(layer)
  const ctx = ink.getContext('2d')!
  const dpr = effectPixelRatio(2)
  ink.width = Math.ceil(innerWidth * dpr)
  ink.height = Math.ceil(innerHeight * dpr)
  ctx.scale(dpr, dpr)
  page.inert = true
  if (!golden) source.style.visibility = 'hidden'
  let mount = golden ? null : source.closest('button')
  mount?.setAttribute('data-empty-mount','')
  let destination: HTMLElement | null | undefined
  let end = start
  let entry: DOMPoint | undefined
  let guideDeltaX = 0
  let guideDelta = 0
  let endFont = initialFont
  let endPadding = initialPadding
  let swapped = false
  let frame = 0
  let stopped = false
  let launch: DOMPoint | undefined
  let launchAngle = 0
  const began = performance.now()
  const windupMs = golden ? 550 : 345
  const stitchMs = golden ? (opening ? 2530 : 2130) : (opening ? 860 : 690)
  const impact = .34
  const castMs = stitchMs * impact * (golden ? .58 : 1)

  const cut = golden ? .57 : .49

  function cleanup() {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(frame)
    layer.remove()
    mount?.removeAttribute('data-empty-mount')
    page.inert = false
    source.style.removeProperty('visibility')
    source.removeAttribute('data-rippling')
    destination?.style.removeProperty('visibility')
    guide.style.removeProperty('translate')
    guide.style.removeProperty('transform')
    shoulder.style.removeProperty('display')
    shoulder.style.removeProperty('opacity')
    sleeveFold.style.removeProperty('opacity')
    arm.setAttribute('d', readyPose.outline)
    grip.setAttribute('transform', `translate(${readyPose.x} ${readyPose.y})`)
    wand.setAttribute('transform', `rotate(${albumWandAngle})`)
    paper.style.removeProperty('--sheet-fold')
    paper.removeAttribute('data-stitch')
    window.removeEventListener('resize', settle)
  }
  function settle() {
    if (!swapped) changeSheet()
    cleanup()
    onFinish()
  }

  function draw(now: number) {
    const elapsed = Math.max(0, now - began)
    const prepare = beat(elapsed, 0, windupMs * .70)
    const actionMs = Math.max(0, elapsed - windupMs)
    // Speed the throw through contact, then let the wave break at its own pace.
    const t = actionMs < castMs
      ? impact * actionMs / castMs
      : Math.min(1, impact + (actionMs - castMs) / stitchMs)
    if (t >= cut && !swapped) {
      swapped = true
      paper.removeAttribute('data-stitch')
      destination = changeSheet()
      if (!destination) { settle(); return }
      end = destination.getBoundingClientRect()
      const mark = golden && opening ? paper.querySelector('.he-entry')?.getBoundingClientRect() : undefined
      if (mark) entry = new DOMPoint(mark.left+mark.width/2,mark.top+mark.height/2)
      endFont = parseFloat(getComputedStyle(destination.querySelector('.stamp-name')!).fontSize)
      endPadding = parseFloat(getComputedStyle(destination).paddingTop)
      if (!golden) destination.style.visibility = 'hidden'
      mount?.removeAttribute('data-empty-mount')
      mount = golden ? null : destination.closest('button')
      mount?.setAttribute('data-empty-mount','')
      guide.style.removeProperty('translate')
      guide.style.removeProperty('transform')
      guideDeltaX = fromGuide.left - guide.getBoundingClientRect().left
      guideDelta = fromGuide.top - guide.getBoundingClientRect().top
    }
    const slide = beat(t, cut, .91)
    const lift = beat(t, golden ? .34 : .25, golden ? .47 : .38) * (1 - slide)
    const arc = Math.sin(slide * Math.PI)
    const x = mix(start.left, end.left, slide) + lift * Math.min(32,start.width*.18) + arc * 11
    const y = mix(start.top, end.top, slide) - lift * Math.min(35,start.height*.24) - arc * 23
    const w = mix(start.width, end.width, slide) - start.width*.08*lift
    const h = mix(start.height, end.height, slide) - start.height*.08*lift
    const tilt = lift * -4 + arc * (opening ? 6 : -6)
    if (!golden) {
      Object.assign(copy.style, { left: '0px', top: '0px', width: w+'px', height: h+'px',
        padding: mix(initialPadding,endPadding,slide)+'px', transform: `translate(${x}px,${y}px) rotate(${tilt}deg)` })
      label.style.fontSize = mix(initialFont,endFont,slide)+'px'
      corner.style.transform = `scale(${lift + .65 * arc})`
    }
    const crouch = beat(t, 0, .09) * (1 - beat(t, .12, .175))
    const lunge = beat(t, .12, .18) * (1 - beat(t, .26, .37))
    const brace = beat(t, golden ? .34 : .27, golden ? .47 : .40) * (1 - beat(t, .54, .75))
    const swing = beat(t, .52, .72) * (1 - beat(t, .76, .93))
    const rebound = Math.sin(Math.PI * beat(t, .82, 1))
    const travel = guideWidth * (-.09 * crouch + .19 * lunge - .23 * brace + (opening ? .07 : .15) * swing - .04 * rebound)
    const lean = Math.max(-1, Math.min(1, pullX * 1.8))
    const roll = lean * (-5*crouch + 12*lunge - 10*brace + 7*swing - 3*rebound)
    const squash = .10*crouch - .07*lunge + .09*brace - .04*swing
    const hop = guideWidth * (.07*crouch - .09*lunge - .11*brace + .04*rebound)
    guide.style.translate = `${guideDeltaX*(1-slide)+pullX*travel}px ${guideDelta*(1-slide) + pullY*travel + hop}px`
    guide.style.transform = `rotate(${6+roll}deg) scale(${1+squash},${1-squash})`
    const fold = swapped ? 1 - beat(t, .49, .89) : beat(t, .42, .49)
    if (!golden) paper.dataset.stitch = 'active'
    paper.style.setProperty('--sheet-fold', String(fold))

    const angle = tilt * Math.PI / 180
    eyelet.classList.toggle('inked', t >= (golden ? .34 : .255) && t < .84)
    if (copy.classList.contains('stamp-lin-education')) copy.style.setProperty('--crease-angle', (lift * 12)+'deg')
    const px = eyelet.offsetLeft + eyelet.offsetWidth / 2
    const py = eyelet.offsetTop + eyelet.offsetHeight / 2
    const hook = golden ? new DOMPoint(start.left + start.width * .62, start.top + start.height * .41) : new DOMPoint(x + px * Math.cos(angle) - py * Math.sin(angle),
      y + px * Math.sin(angle) + py * Math.cos(angle))
    const toArt = art.getScreenCTM()!.inverse()
    const printCenter = new DOMPoint(x + w / 2, y + h / 2).matrixTransform(toArt)
    const dx = printCenter.x - 265, dy = printCenter.y - 181
    const length = Math.max(1, Math.hypot(dx, dy))
    const gazeX = dx / length, gazeY = dy / length

    // Lift the mitten to cheek height, hold, then lead the thread with the downstroke.
    const liftArm = prepare * (1 - beat(t, .055, .14))
    const extend = beat(t, .055, .14) * (1 - beat(t, .7, .96))
    const handX = -30*liftArm + (90+64*Math.max(0,gazeX))*extend - 84*brace
    const handY = -104*liftArm + (-30 + 30*gazeY)*extend - 46*brace
    arm.setAttribute('d', `M173 264C181 280 ${166+handX} ${302+handY} ${147+handX} ${321+handY}c-14 1-24 13-23 25c1 15 12 26 27 26q16 0 24-19Q194 341 205 326`)
    shoulder.style.display = 'inline'
    shoulder.style.opacity = String(beat(Math.max(liftArm,extend), .02, .35))
    sleeveFold.style.opacity = String(1 - Math.max(liftArm,extend))
    grip.setAttribute('transform', `translate(${readyPose.x+handX} ${readyPose.y+handY})`)
    const target = hook.matrixTransform(grip.getScreenCTM()!.inverse())
    const aim = Math.atan2(target.x, -target.y) * 180 / Math.PI
    const turn = ((aim - albumWandAngle + 540) % 360) - 180
    const wrist = beat(t, .01, .145) * (1 - beat(t, .84, 1))
    wand.setAttribute('transform', `rotate(${albumWandAngle + -157*liftArm + turn*wrist + 8*lift})`)
    const tip = new DOMPoint(0, -218).matrixTransform(wand.getScreenCTM()!)
    ctx.clearRect(0, 0, ink.width / dpr, ink.height / dpr)
    if (golden) {
      if (!launch && t>=.135) launch=tip
      if (!swapped && t >= impact) source.setAttribute('data-rippling','')
      goldWave(ctx,tip,launch ?? tip,hook,t,elapsed/windupMs,opening,start,entry)
    } else {
      const reach = beat(t, .135, .255) * (1 - beat(t, .82, .98))
      const bow = Math.sin(reach * Math.PI) * 24 + arc * 13 * (1-brace) + lift * 4
      if (reach > 0) {
        const tx = mix(tip.x, hook.x, reach), ty = mix(tip.y, hook.y, reach)
        ctx.beginPath()
        ctx.moveTo(tip.x,tip.y)
        ctx.bezierCurveTo(mix(tip.x,tx,.35)-bow,mix(tip.y,ty,.35)-bow,
          mix(tip.x,tx,.7)+bow,mix(tip.y,ty,.7)+bow,tx,ty)
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#592487'
        ctx.lineWidth = 2.4
        ctx.stroke()
        ctx.strokeStyle = '#dea9ff'
        ctx.lineWidth = 1
        ctx.stroke()
      }
      if (!launch && t >= .135) {
        launch = tip
        launchAngle = Math.atan2(hook.y-tip.y, hook.x-tip.x)
      }
      drawNibBurst(ctx, t, tip, launch ?? tip, launch ? launchAngle : Math.atan2(hook.y-tip.y, hook.x-tip.x), guideWidth / 84)
      for (let i = 0; i < 3; i++) {
        const pop = beat(t, .27 + i * .035, .49 + i * .035)
        if (!pop || pop === 1) continue
        const dx = (i - 1) * 12
        ctx.beginPath()
        ctx.moveTo(hook.x + dx * pop, hook.y - 15 * pop)
        ctx.lineTo(hook.x + dx * pop + dx * (1-pop), hook.y - 15 * pop - 6 * (1-pop))
        ctx.strokeStyle = '#944ed2'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      const spark = Math.sin(Math.PI * beat(t, .77, .97))
      if (spark > .01) {
        ctx.save()
        ctx.translate(hook.x, hook.y)
        ctx.scale(spark,spark)
        ctx.beginPath()
        ctx.moveTo(0,-9); ctx.quadraticCurveTo(1,-1,7,0); ctx.quadraticCurveTo(1,1,0,9)
        ctx.quadraticCurveTo(-1,1,-7,0); ctx.quadraticCurveTo(-1,-1,0,-9)
        ctx.fillStyle = '#a254dc'
        ctx.fill()
        ctx.restore()
      }
    }
    if (t === 1) settle()
    else frame = requestAnimationFrame(draw)
  }
  window.addEventListener('resize', settle)
  draw(began)
  return cleanup
}
