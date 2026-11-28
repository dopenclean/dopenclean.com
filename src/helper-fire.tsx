import gsap from 'gsap'
import type { RefObject } from 'react'
import styles from './index-header.module.css'

const flameCount = 17
const flamesArt = [
  'M-17 1C-22-7-14-16-16-26Q-11-23-9-18C-8-32 4-35 1-49C16-37 6-29 13-22Q17-25 19-31C22-15 24-5 15 2Q1 5-17 1Z',
  'M-16 1Q-20-8-10-18Q-12-12-6-11C-14-29 12-32 9-48Q19-37 9-24C2-13 15-14 16-23Q26-9 14 2Q0 6-16 1Z',
  'M-17 2Q-23-11-9-21Q-11-17-7-13C0-22-6-30-1-37C0-28 13-27 12-14Q17-16 19-23Q25-4 15 2Q-2 5-17 2Z',
]
const smoke = 'M-17 4C-24-1-21-11-14-13C-13-22-1-25 5-18C15-22 23-13 20-6C29 3 19 14 11 12C5 21-6 18-9 13Q-19 15-17 4Z'

export function FireEffects({ effectsRef }: { effectsRef: RefObject<SVGSVGElement | null> }) {
  return <svg ref={effectsRef} className={styles.fireEffects} aria-hidden="true">
    {Array.from({ length: flameCount }, (_, i) => <g key={i} data-smoke="">
      <path d={smoke} fill={i % 3 === 0 ? '#b3a69f' : '#e5ded6'} stroke="#302823" strokeWidth="1.6" />
      <path d="M-14-4Q-13-11-6-11M8 9Q15 10 16 3" fill="none" stroke="#63564d" strokeWidth="1.4" strokeLinecap="round" />
    </g>)}
    <path data-ember-edge="" fill="none" stroke="#713722" strokeWidth="3" strokeLinecap="round" />
    {Array.from({ length: flameCount }, (_, i) => <g key={i} data-flame="">
      <path d={flamesArt[i % flamesArt.length]} fill="#ef6639" stroke="#39221d" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-9 1C-14-8-4-12-5-23Q0-20 0-14Q6-20 7-26C14-12 8-10 12-5Q8 7-9 1Z" fill="#ffda76" />
      <path d="M-5-48q-6-5 1-13q3 8-1 13Z" fill="#d94e30" />
    </g>)}
    <g data-fireball="">
      <path d="M-12 6C-21-7-10-16-12-25Q-7-22-6-16Q3-25 0-34C15-26 6-19 13-15L16-20C24-5 17 8 8 12Q-3 19-12 6Z" stroke="#322018" strokeWidth="2" fill="#ee6330" />
      <path d="M-8 6Q-14-2-7-11Q-6-7-3-7Q4-11 4-19Q16-4 8 6Q1 13-8 6Z" fill="#ffdc74" />
      <path d="M-4 6Q-6 1 0-6Q8 3 3 7Z" fill="#fff4c9" />
    </g>
    <path data-impact="" d="M-32 4l21-9-11-15 17 9 4-30 7 27 18-12-11 20 26 3-28 6 8 12-16-5-7 20-3-21-19 8 11-14Z" fill="#fff1ad" stroke="#452823" strokeWidth="1.5" />
  </svg>
}

// The shoulder and wrist meet the original sprite at the same two ink contours.
const openPalm = 'M905 633Q931 648 948 655Q973 651 992 627C1001 614 1013 621 1007 637Q1034 617 1044 627C1056 645 1026 681 1000 694Q961 730 904 745L880 752'
const raisedPalm = 'M905 633Q931 610 942 579Q936 556 943 536Q948 523 956 534L961 552Q974 536 985 514C993 499 1006 504 1001 521Q1015 510 1021 519Q1026 538 1000 569Q988 585 976 590Q953 674 906 734L880 752'

export function FirePalm({ palmRef }: { palmRef: RefObject<SVGSVGElement | null> }) {
  return <svg ref={palmRef} className={styles.firePalm} viewBox="0 0 1254 1254" aria-hidden="true">
    <path data-palm-fill="" d={openPalm + 'L810 752V633Z'} fill="#fdfdfd" />
    <path data-palm-line="" d={openPalm} fill="none" stroke="#090909" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
}

export function addFireSequence(timeline: gsap.core.Timeline, {
  stage, ghost, palm, effects, flight, profile, outline, origin, landing, restingOffset, drawAt, clearAt,
}: {
  stage: HTMLDivElement
  ghost: HTMLImageElement
  palm: SVGSVGElement
  effects: SVGSVGElement
  flight: HTMLImageElement | null
  profile: HTMLDivElement
  outline: SVGRectElement
  origin: { x: number; y: number }
  landing: { x: number; y: number }
  restingOffset: number
  drawAt: number
  clearAt: number
}) {
  const frame = outline.ownerSVGElement!
  const size = parseFloat(getComputedStyle(stage).width)
  const homeX = origin.x - landing.x
  const homeY = origin.y - landing.y + restingOffset
  const bounds = frame.getBoundingClientRect()
  const card = profile.getBoundingClientRect()
  const viewport = effects.parentElement!.getBoundingClientRect()
  const centerX = origin.x - viewport.x
  const centerY = origin.y - viewport.y + restingOffset
  const palmX = centerX + (1001 / 1254 - 0.5) * size
  const palmY = centerY + (632 / 1254 - 0.5) * size - 9
  const impactX = palmX - 6
  const impactY = bounds.bottom - viewport.y
  const ball = effects.querySelector('[data-fireball]')!
  const flash = effects.querySelector('[data-impact]')!
  const edge = effects.querySelector('[data-ember-edge]')!
  const flames = Array.from(effects.querySelectorAll<SVGGElement>('[data-flame]'))
  const clouds = effects.querySelectorAll('[data-smoke]')
  const openAt = clearAt + 0.1
  const chargeAt = openAt + 0.12
  const throwAt = chargeAt + 0.52
  const hitAt = throwAt + 0.22
  const burnDuration = 0.95
  const travelAt = hitAt + burnDuration + 0.3
  const landedAt = travelAt + 0.67
  const changePalm = (path: string, at: number) => {
    timeline.set(palm.querySelector('[data-palm-fill]'), { attr: { d: path + 'L810 752V633Z' } }, at)
      .set(palm.querySelector('[data-palm-line]'), { attr: { d: path } }, at)
  }
  timeline.set(frame, { autoAlpha: 1 }, drawAt)
    .to(outline, { attr: { 'stroke-dashoffset': 0 }, duration: 0.48, ease: 'power1.inOut' }, drawAt)
    .set(effects, { display: 'block' }, openAt)
    .set(ghost, { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%,0 60%,35% 60%,35% 50.5%,0 50.5%)' }, openAt)
    .set(palm, { visibility: 'visible' }, openAt)
  changePalm(openPalm, openAt)
  timeline.fromTo(ball, { x: palmX, y: palmY, scale: 0, rotation: -14, visibility: 'visible' },
    { scale: 0.65, y: palmY - 5, rotation: 7, duration: 0.29, ease: 'back.out(1.6)', immediateRender: false }, chargeAt)
    .to(ball, { scaleX: 0.78, scaleY: 0.58, rotation: -6, duration: 0.14 }, throwAt - 0.14)
    .to(stage, { y: homeY + 4, duration: 0.14 }, throwAt - 0.14)
    .to(stage, { y: homeY - 5, duration: 0.09, ease: 'power2.out' }, throwAt)
    .to(stage, { y: homeY, duration: 0.25, ease: 'sine.inOut' }, hitAt)
    .set(ball, { rotation: 169 }, throwAt)
    .to(ball, { x: impactX, y: impactY, scaleX: 0.45, scaleY: 0.95, rotation: 180, duration: 0.22, ease: 'power1.out' }, throwAt)
    .set(ball, { visibility: 'hidden' }, hitAt)
    .set(edge, { visibility: 'visible' }, hitAt)
    .fromTo(flash, { x: impactX, y: impactY, scale: 0.22, visibility: 'visible' },
      { scale: 1.15, duration: 0.065, immediateRender: false }, hitAt)
    .to(flash, { scale: 0, duration: 0.11 }, hitAt + 0.065)
    .set(palm, { visibility: 'hidden' }, hitAt + 0.3)
    .set(ghost, { clearProps: 'clipPath' }, hitAt + 0.3)
  changePalm(raisedPalm, throwAt)
  changePalm(openPalm, hitAt + 0.17)

  // The flame roots and the edge removing the actual profile share one contour.
  const left = bounds.left - 2
  const bottom = bounds.bottom + 2
  const width = bounds.width + 4
  const height = bounds.height + 4
  const fronts = flames.map((node, i) => {
    const x = left + i * width / (flames.length - 1)
    const delay = Math.abs(x - viewport.x - impactX) / width * 0.54
    return { node, x, delay }
  })
  const clock = { progress: 0 }
  timeline.to(clock, {
    progress: 1, duration: burnDuration, ease: 'none',
    onUpdate: () => {
      let edgePath = ''
      let drawing = false
      const points = fronts.map(({ node, x, delay }, i) => {
        const t = Math.max(0, Math.min(1, (clock.progress - delay) / 0.63))
        const flicker = Math.sin(i * 3.1 + clock.progress * 21)
        const y = bottom - t * height - Math.sin(Math.PI * t) * flicker * 7
        const strength = Math.min(1, t * 12, (1 - t) * 7)
        if (strength > 0) {
          edgePath += `${drawing ? 'L' : 'M'}${x - viewport.x} ${y - viewport.y} `
        }
        drawing = strength > 0
        node.style.visibility = strength > 0 ? 'visible' : 'hidden'
        node.setAttribute('transform', `translate(${x - viewport.x} ${y - viewport.y}) skewX(${flicker * 12}) scale(${strength * width / 475} ${strength * (0.68 + flicker * 0.28)})`)
        return `${x - card.left}px ${y - card.top}px`
      })
      edge.setAttribute('d', edgePath)
      profile.style.clipPath = `polygon(-20px -20px, calc(100% + 20px) -20px, ${points.reverse().join(',')})`
    },
  }, hitAt)
  fronts.forEach(({ x, delay }, i) => {
    const t = 0.14 + (i % 4) * 0.19
    const at = hitAt + (delay + t * 0.63) * burnDuration
    const startX = x - viewport.x
    const startY = bottom - viewport.y - height * t
    const drift = 14 * Math.sin(i * 2.4)
    timeline.fromTo(clouds[i], { x: startX, y: startY, scale: 0, rotation: i * 21, visibility: 'visible' },
      { x: startX + drift, y: startY - 20, scale: 0.65 + (i % 3) * 0.22, duration: 0.23, immediateRender: false }, at)
      .to(clouds[i], { x: startX + drift * 2, y: startY - 57, scale: 0, rotation: i * 21 + 32, duration: 0.35, ease: 'sine.in' }, at + 0.23)
  })
  timeline.set(profile, { autoAlpha: 0 }, hitAt + burnDuration)
    .set(effects, { clearProps: 'display' }, travelAt + 0.12)

  const arcHeight = Math.min(50, Math.abs(homeX) * 0.27)
  const travel = { progress: 0 }
  const setX = gsap.quickSetter(stage, 'x', 'px')
  const setY = gsap.quickSetter(stage, 'y', 'px')
  const setRotation = gsap.quickSetter(stage, 'rotation', 'deg')
  const setScaleX = gsap.quickSetter(stage, 'scaleX')
  const setScaleY = gsap.quickSetter(stage, 'scaleY')

  if (flight) {
    timeline
      .set(ghost, { autoAlpha: 0 }, travelAt)
      .set(flight, { autoAlpha: 1 }, travelAt)
      .set(flight, { autoAlpha: 0 }, landedAt)
      .set(ghost, { autoAlpha: 1 }, landedAt)
  }

  timeline.to(travel, {
    progress: 1,
    duration: 0.67,
    ease: 'power2.out',
    onUpdate: () => {
      const progress = travel.progress
      const arc = Math.sin(Math.PI * progress)
      setX(homeX * (1 - progress))
      setY(homeY * (1 - progress) - arcHeight * arc)
      setRotation(-14 * arc)
      setScaleX(1 + 0.15 * arc)
      setScaleY(1 - 0.09 * arc)
    },
  }, travelAt)
  timeline.set(stage, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 }, landedAt)
}
