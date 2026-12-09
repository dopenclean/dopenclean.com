import { KdsChargeArt } from './kds-charge-art'
import puffArt from './helper-puffs.svg'
import { useEffect, useId, useRef, useState, type ReactEventHandler, type RefObject } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import styles from './index-header.module.css'
import { castBetweenScenes } from './scene-transition'
import { readyPose, restingGrip, throwFrames } from './wand-poses'
import { prepareProjectAssets, projectScene } from './project-motion'

const sections = ['What I Do', 'Projects', 'Experiments', 'Philosophy']
const trailPuffs = 7
const puffsPerLink = 5
const burstPuffs = sections.length * puffsPerLink
const puffSprite = new Image()
puffSprite.src = puffArt
// Opening sprite proportions, measured from the grip on the 512-unit casting canvas.
const wandLength = 218
const releasePose = throwFrames[1]
const windupGrip = { ...restingGrip, angle: -24 }
function gripTransform({ x, y }: typeof restingGrip) {
  return `translate(${x} ${y})`
}

function wandTip(grip: typeof restingGrip, bodyTilt: number, size: number) {
  const angle = grip.angle * Math.PI / 180
  const tilt = bodyTilt * Math.PI / 180
  const x = grip.x - 256 + wandLength * Math.sin(angle)
  const y = grip.y - 256 - wandLength * Math.cos(angle)
  return {
    x: (x * Math.cos(tilt) - y * Math.sin(tilt)) * size / 512,
    y: (x * Math.sin(tilt) + y * Math.cos(tilt)) * size / 512,
  }
}

export function GhostWithWand({ grip, wand, arm, electricArt, atReady = false, angle, onLoad, onError }: {
  grip?: RefObject<SVGGElement | null>
  wand?: RefObject<SVGGElement | null>
  arm?: RefObject<SVGPathElement | null>
  angle?: number
  electricArt?: boolean
  atReady?: boolean
  onLoad?: ReactEventHandler<HTMLImageElement>
  onError?: ReactEventHandler<HTMLImageElement>
}) {
  const body = `${import.meta.env.BASE_URL}helper-cast.webp`
  const pose = atReady ? readyPose : restingGrip
  return <>
    <img src={body} alt="" onLoad={onLoad} onError={onError} />
    <svg viewBox="0 0 512 512">
      <g className="wand-blink" opacity="0" fill="#fdfdfd" aria-hidden="true">
        <g transform="translate(255 185) rotate(-16)">
          <g className="wand-lid"><ellipse rx="22" ry="30"/><path d="M-17 9Q0 22 17 9" fill="none" stroke="#101010" strokeWidth="6" strokeLinecap="round"/></g>
        </g>
        <g transform="translate(336 171) rotate(-17)">
          <g className="wand-lid"><ellipse rx="22" ry="30"/><path d="M-17 9Q0 22 17 9" fill="none" stroke="#101010" strokeWidth="6" strokeLinecap="round"/></g>
        </g>
      </g>
      <g data-throw-arm="">
        {electricArt && <path className="kds-neck-join" fill="#fdfdfd" d="M180 258H281V345H197L190 335H275V271H178Z"/>}
        <path d="M177 264C166 284 167 313 193 340H280V264Z" fill="#fdfdfd" />
        <path d="M177 264C166 284 167 313 193 340" fill="none" stroke="#090909" strokeWidth="9" />
      </g>
      <g ref={grip} transform={gripTransform(pose)}>
        <g ref={wand} transform={`rotate(${angle ?? pose.angle})`}>
          <path fill="#090909" d={`M-2 -${wandLength}H2L8 -44H11V27Q11 39 0 40Q-11 39 -11 27V-44H-8Z`} />
          <path d="M-13 -43H13V-36H-13ZM-13 14H13V21H-13Z" fill="white" stroke="#090909" strokeWidth="3" strokeLinejoin="round" />
          {electricArt && <g className="kds-tip" transform="translate(0 -218)" pointerEvents="none">
            <g className="oms-plasma">
              <circle r="66" fill="#087fff" opacity=".52" style={{filter:'blur(22px)'}}/>
              <g className="oms-arcs" fill="#52d6ff">
                <path d="M-112 29L-64 -13 -68 7 -34 -26 -44 -2 0 -7 -30 15 -25 1 -78 33 -71 14Z M4 -5L48 -35 42 -15 101 -44 64 -6 68 -24 33 2 37 -13Z"/>
                <path d="M-16 1L-42 -38 -30 -33 -48 -79 -14 -40 -26 -45Z M8 7L24 31 29 22 52 74 22 44 20 51Z"/>
              </g>
              <path d="M-22 1L-8 -8 -9 -24 2 -11 19 -17 12 -4 25 5 9 9 3 24 -4 10 -17 13Z" fill="#ecffff"/>
            </g>
            <circle r="29" fill="#237cff" opacity=".56" style={{filter:'blur(10px)'}}/>
            <g className="kds-tip-forks" fill="#49dbff">
              <path d="M-3 2L-26 -7L-17 -11L-46 -29L-9 -15L-15 -9Z M4 0L23 -16L21 -9L44 -16L15 1L17 -7Z"/>
              <path d="M0 -4L-5 -26L2 -22L8 -48L8 -13L2 -17Z M2 4L17 17L12 18L24 34L6 16L11 14Z"/>
            </g>
            <path fill="#edffff" d="M-3 -6L1 -12L4 -3L10 0L4 4L0 11L-4 4L-9 2Z"/>
          </g>}
        </g>
      </g>
      <path ref={arm} data-throw-arm="" d={atReady ? readyPose.outline : releasePose.outline} fill="#fdfdfd" stroke="#090909" strokeWidth="9" strokeLinecap="round" />
      <path data-sleeve-fold="" d="M168 291Q178 270 192 259Q195 257 197 260Q198 262 195 265Q182 279 173 296Z" fill="#090909" />
      {electricArt && <KdsChargeArt/>}
    </svg>
    <img data-mitten="" src={body} alt="" />
  </>
}

export function HelperSpell({ active, settled, prepare, summoning, heldPose, onWandHeld }: {
  active: boolean
  settled: boolean
  prepare: boolean
  summoning: boolean
  heldPose: RefObject<HTMLDivElement | null>
  onWandHeld: (held: boolean) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const grip = useRef<SVGGElement>(null)
  const wand = useRef<SVGGElement>(null)
  const arm = useRef<SVGPathElement>(null)
  const orbColor = useId()
  const [asset, setAsset] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [ready, setReady] = useState(false)
  const [preparedSize, setPreparedSize] = useState('')
  const sequence = useRef<gsap.core.Timeline | null>(null)
  const sizeKey = innerWidth + 'x' + innerHeight
  const build = active || ((prepare || summoning) && preparedSize === sizeKey)
  const showSettled = active && settled

  useEffect(() => {
    if (!prepare || asset !== 'ready' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    const measureWhenReady = async () => {
      await Promise.all([document.fonts.load('1em "The Last Shuriken"'), document.fonts.load('1em "Bubble Sans"')]).catch(() => {})
      if (!cancelled) setPreparedSize(innerWidth + 'x' + innerHeight)
    }
    const idle = window.requestIdleCallback?.(measureWhenReady)
    const timer = idle === undefined ? window.setTimeout(measureWhenReady,150) : undefined
    window.addEventListener('resize',measureWhenReady)
    return () => {
      cancelled = true
      if (idle !== undefined) window.cancelIdleCallback(idle)
      window.clearTimeout(timer)
      window.removeEventListener('resize',measureWhenReady)
    }
  }, [prepare,asset])

  useEffect(() => {
    if (!active || !ready) return
    let activeVisit = true
    async function warmAlbum() {
      await prepareProjectAssets()
      if (activeVisit && !document.getElementById('root')?.inert) {
        window.dispatchEvent(new Event('prepare-album'))
      }
    }
    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(warmAlbum)
      return () => { activeVisit = false; window.cancelIdleCallback(idle) }
    }
    const timer = window.setTimeout(warmAlbum, 250)
    return () => { activeVisit = false; window.clearTimeout(timer) }
  }, [active, ready])

  useGSAP(() => {
    setReady(false)
    if (!build || !root.current || !heldPose.current || asset === 'loading') return
    const panel = root.current
    const links = Array.from(panel.querySelectorAll('a'))
    const caster = panel.querySelector('[data-caster]')!
    const orb = panel.querySelector('[data-orb]')!
    const wind = panel.querySelector('[data-wind]')!
    const shock = panel.querySelector('[data-shock]')!
    const smoke = panel.querySelectorAll('[data-puff]')
    const fragments = panel.querySelectorAll('[data-fleck]')
    if (showSettled || asset === 'failed' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onWandHeld(asset === 'ready')
      gsap.set(links, { autoAlpha: 1 })
      setReady(true)
      return
    }
    const scene = panel.parentElement!
    if (!active) scene.dataset.measureCast = ''
    const pose = heldPose.current.getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    const rows = links.map(link => link.getBoundingClientRect())
    delete scene.dataset.measureCast
    const size = pose.width
    const x = pose.left + size / 2 - box.left - box.width / 2
    const y = pose.top + size / 2 - box.top - box.height / 2
    const launchAt = 0.65
    const windupTip = wandTip(windupGrip, -9, size)
    const releaseTip = wandTip(releasePose, 5, size)
    const tipX = x + 4 + releaseTip.x
    const tipY = y + releaseTip.y
    const tl = gsap.timeline({paused:true})
    sequence.current = tl
    tl.set(caster, { width: size, height: size, xPercent: -50, yPercent: -50, x, y, autoAlpha: 1 })
      .set(panel, { attr: { 'data-casting': 'true' } }, 0)
      .call(() => onWandHeld(true), [], 0)
      .fromTo(caster, { rotation: 0 }, { rotation: -9, y: y + 4, duration: 0.28 }, 0)
      .to(wand.current, { attr: { transform: `rotate(${windupGrip.angle})` }, duration: 0.22, ease: 'steps(5)' }, 0.02)
      .fromTo(orb, { x: x + windupTip.x, y: y + 4 + windupTip.y, scale: 0, autoAlpha: 1 },
        { scale: 0.9, duration: 0.28, ease: 'back.out(1.4)', immediateRender: false }, 0.27)
      .to(orb, { rotation: 825, duration: 0.85, ease: 'power1.in' }, 0.27)
      .to(caster, { rotation: 5, x: x + 4, y, duration: 0.09 }, 0.56)
      .to(caster, { x: x - 5, rotation: -4, duration: 0.11, ease: 'power2.out' }, launchAt)
      .to(caster, { x, rotation: 0, duration: 0.24 }, 0.76)
      .to(orb, { x: tipX, y: tipY, duration: 0.09, ease: 'power3.in' }, 0.56)
      .to(orb, { x: 0, scale: 1, duration: 0.31, ease: 'power2.out' }, launchAt)
      .to(orb, { y: tipY - 16, duration: 0.1, ease: 'sine.out' }, launchAt)
      .to(orb, { y: 0, duration: 0.21, ease: 'sine.inOut' }, 0.75)
      .fromTo(wind, { x: tipX, y: tipY, scaleX: 0.25, autoAlpha: 1 },
        { x: -15, y: 0, scaleX: 1, duration: 0.32, immediateRender: false }, launchAt)
      .to(wind, { autoAlpha: 0, scaleX: 0.6, duration: 0.12 }, 0.97)
      .to(orb, { scale: 0.25, duration: 0.1 }, 0.98)
      .to(orb, { scale: 1.7, autoAlpha: 0, duration: 0.12 }, 1.08)
      .fromTo(shock, { scale: 0.16, rotation: -15, autoAlpha: 1 }, {
        scale: 1.15, rotation: 9, duration: 0.23, ease: 'expo.out', immediateRender: false,
      }, 1.08)
      .to(shock, { autoAlpha: 0, duration: 0.12 }, 1.22)
      .set(panel, { attr: { 'data-casting': 'false' } }, 1.21)
      .set(caster, { autoAlpha: 0 }, 1.21)
    tl.set(caster, { attr: { 'data-reaching': 'true' } }, throwFrames[0].time)
    for (const frame of throwFrames) {
      tl.set(arm.current, { attr: { d: frame.outline } }, frame.time)
        .set(grip.current, { attr: { transform: gripTransform(frame) } }, frame.time)
        .set(wand.current, { attr: { transform: `rotate(${frame.angle})` } }, frame.time)
    }
    tl.set(caster, { attr: { 'data-lowered': 'true' } }, throwFrames[throwFrames.length - 1].time)
    const puffAnimations: Animation[] = []
    smoke.forEach((puff, i) => {
      const trail = i < trailPuffs
      const progress = i / trailPuffs
      const angle = (i - trailPuffs) * 2.4
      const burstIndex = Math.max(0, i - trailPuffs)
      const rowIndex = Math.floor(burstIndex / puffsPerLink)
      const row = rows[rowIndex]
      const column = burstIndex % puffsPerLink
      const startX = trail ? tipX * (1 - progress) : Math.cos(angle) * 8
      const startY = trail ? tipY * (1 - progress) - Math.sin(progress * Math.PI) * 16 : Math.sin(angle) * 7
      const endX = trail ? startX - 10 : row.left - box.left - box.width / 2 + row.width * (column + 0.5) / puffsPerLink
      const endY = trail ? startY - 9 : row.top - box.top - box.height / 2 + row.height / 2 + Math.sin(angle) * 3
      const at = trail ? launchAt + progress * 0.23 : 1.08 + rowIndex * 0.045
      const scale = trail ? 0.35 + progress * 0.3 : 1.6 + (column % 3) * 0.18
      const clearAt = at + (trail ? 0.28 : 0.35 + column * 0.018)
      const roll = (i * 19) % 48 - 24
      const holdEnd = Math.max(.28, clearAt - at)
      const duration = holdEnd + .4
      const transform = (x: number, y: number, zoom: number, rotation: number) =>
        `translate3d(${x}px,${y}px,0) rotate(${rotation}deg) scale(${zoom})`
      const peak = transform(endX, endY, scale, roll + 22)
      tl.call(() => {
        const sprite = puff as HTMLElement
        sprite.style.visibility = 'visible'
        const animation = sprite.animate([
          { transform: transform(startX, startY, .05, roll), easing: 'cubic-bezier(.22,.61,.36,1)' },
          { transform: peak, offset: .28 / duration },
          { transform: peak, offset: holdEnd / duration, easing: 'ease-in-out' },
          { transform: transform(endX + Math.cos(angle) * 12, endY - 16, 0, roll + 22) },
        ], { duration: duration * 1000 })
        animation.onfinish = () => {
          sprite.style.visibility = 'hidden'
          if (i === smoke.length - 1) setReady(true)
        }
        puffAnimations.push(animation)
      }, [], at)
    })
    links.forEach((link, i) => {
      const target = rows[i]
      const at = 1.08 + i * 0.045
      tl.set(fragments[i], { display: 'block', visibility: 'visible', x: 0, y: 0 }, at).to(fragments[i], {
        x: target.left - box.left - box.width/2, y: target.bottom - box.top - box.height/2 - 4,
        duration: 0.2, ease: 'power2.out', immediateRender: false,
      }, at).set(fragments[i], { display: 'none' }, at + 0.2)
        .set(link, { visibility: 'visible' }, at + 0.28)
    })
    return () => {
      sequence.current = null
      puffAnimations.forEach(animation => animation.cancel())
      smoke.forEach(puff => (puff as HTMLElement).style.removeProperty('visibility'))
    }
  }, { scope: root, dependencies: [build, asset, showSettled, sizeKey, heldPose, onWandHeld], revertOnUpdate: true })

  useGSAP(() => {
    if (active) sequence.current?.play()
  }, {scope:root, dependencies:[active,build,asset,showSettled,sizeKey]})

  return <div ref={root} className={`helperTypography ${styles.spellPanel}`} hidden={!active}>
    <div data-caster="" data-wand-art="" aria-hidden="true">
      <GhostWithWand grip={grip} wand={wand} arm={arm}
        onLoad={event => { void Promise.all([event.currentTarget.decode(), puffSprite.decode()]).then(() => setAsset('ready'), () => setAsset('failed')) }}
        onError={() => setAsset('failed')} />
    </div>
    <svg data-orb="" viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <radialGradient id={orbColor} cx="44%" cy="43%" r="60%">
          <stop offset="0" stopColor="#f1ffff" />
          <stop offset=".35" stopColor="#9df8ff" />
          <stop offset=".68" stopColor="#2dcdf5" />
          <stop offset="1" stopColor="#1262b5" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="17" fill={`url(#${orbColor})`} />
      {[0,120,240].map(angle => <g key={angle} transform={`rotate(${angle} 20 20)`}>
        <path fill="#136ebc" d="M2 20C4 5 21 0 32 8C20 4 9 13 12 23C14 30 22 31 26 26C21 36 5 31 6 20Q6 14 10 10Q5 13 2 20Z" />
        <path fill="none" stroke="#d8ffff" strokeWidth="1.15" strokeLinecap="round" d="M4 18Q7 6 19 6M11 18Q11 25 17 27" />
      </g>)}
    </svg>
    <svg data-shock="" viewBox="-50 -50 100 100" aria-hidden="true">
      <path d="m-49 8 31-12-13-17 21 9 5-34 9 31 26-20-14 28 33 2-33 8 12 24-24-15-11 31-3-30-24 12 15-21Z" fill="white" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M-32 1Q-34-21-12-29M10 30Q29 24 32 8" fill="none" stroke="currentColor" strokeWidth="2"/>
    </svg>
    {Array.from({ length: trailPuffs + burstPuffs }, (_, i) =>
      <div key={i} data-puff="" aria-hidden="true" style={{backgroundPositionX:i%3===0?'right':'left'}}/>
    )}
    <svg data-wind="" viewBox="0 0 80 40" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M2 24Q20 9 54 14Q76 16 74 9Q72 4 68 8M14 30Q30 20 49 21M28 6Q44 3 57 7" strokeWidth="2"/>
    </svg>
    {sections.map(label => <i key={label} data-fleck="" aria-hidden="true" />)}
    <nav inert={!ready} aria-label="Portfolio sections">{sections.map(label =>
      <a key={label} href={label === 'What I Do' ? `${import.meta.env.BASE_URL}about` : label === 'Projects' ? `${import.meta.env.BASE_URL}projects` : '#helper'}
        onClick={event => {
          if (label !== 'What I Do' && label !== 'Projects') {
            event.preventDefault()
            return
          }
          const pose = heldPose.current
          if (!pose || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          const link = event.currentTarget
          if (label === 'Projects') void projectScene(pose, link, link.href, true)
          else void castBetweenScenes(pose, link, link.href, 'about')
        }}>{label}</a>
    )}</nav>
  </div>
}
