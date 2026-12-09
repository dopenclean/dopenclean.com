import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react'
import { addFireSequence, FireEffects, FirePalm } from './helper-fire'
import { ghostArtwork, getInkMotion, inkImpact, inkRiseEase, inkRiseTimeAt } from './helper-rise'
import styles from './index-header.module.css'
import { GhostWithWand, HelperSpell } from './helper-spell'
import { ghostImage } from './ghost-image'

gsap.registerPlugin(useGSAP)

const restingOffset = 16
const riseAt = 0.66
const riseDuration = 0.62
const inkCloseAt = riseAt + riseDuration
const inkSqueezeDuration = 0.14
const inkPinchDuration = 0.07
const inkBead = { scaleX: 0.8, scaleY: 0.8 }
const artworkStyles = {
  '--ghost-art-width': ghostArtwork.width,
  '--ghost-art-height': ghostArtwork.height,
  '--ghost-art-center-x': ghostArtwork.centerX,
  '--ghost-art-center-y': ghostArtwork.centerY,
} as CSSProperties

export type HelperPhase = 'prompt' | 'summoning' | 'idle' | 'returning'

function getPromptGeometry(parts: Element[]) {
  const centers = parts.map((part) => {
    const bounds = part.getBoundingClientRect()
    return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
  })
  const origin = centers[0]
  return { origin, offsets: centers.map(({ x, y }) => ({ x: origin.x - x, y: origin.y - y })) }
}

function getGhostLanding(slot: HTMLDivElement, stage: HTMLDivElement) {
  const bounds = slot.getBoundingClientRect()
  const size = Number.parseFloat(getComputedStyle(stage).width)

  // Animation coordinates use the square image's center, while the slot centers the ink.
  return {
    x: bounds.x + bounds.width / 2 + (0.5 - ghostArtwork.centerX) * size,
    y: bounds.y + bounds.height / 2 + (0.5 - ghostArtwork.centerY) * size,
  }
}

export function HelperGhost({
  ghostRef, punchRef, flightRef, profileRef, outlineRef,
  punchAvailable, flightAvailable, focusTrigger, phase, onPhaseChange, preparingReturn,
}: {
  ghostRef: RefObject<HTMLImageElement | null>
  punchRef: RefObject<HTMLImageElement | null>
  flightRef: RefObject<HTMLImageElement | null>
  profileRef: RefObject<HTMLDivElement | null>
  outlineRef: RefObject<SVGRectElement | null>
  punchAvailable: boolean
  flightAvailable: boolean
  focusTrigger: boolean
  preparingReturn: boolean
  phase: HelperPhase
  onPhaseChange: (phase: HelperPhase) => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const arrowRef = useRef<SVGSVGElement>(null)
  const hintRef = useRef<HTMLSpanElement>(null)
  const dotRef = useRef<HTMLSpanElement>(null)
  const landingRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const heldPoseRef = useRef<HTMLDivElement>(null)
  const effectsRef = useRef<SVGSVGElement>(null)
  const palmRef = useRef<SVGSVGElement>(null)
  const [wandHeld, setWandHeld] = useState(false)
  const replayFromAbout = history.state?.replaySpell === true && document.querySelector('.scene-transition') !== null
  const [enteringFromAbout, setEnteringFromAbout] = useState(replayFromAbout || preparingReturn)
  const focusOnReveal = useRef(false)
  const settledVisit = useRef(phase === 'idle' && !replayFromAbout && !preparingReturn)
  const { contextSafe } = useGSAP({ scope: rootRef })

  useEffect(() => {
    if (!enteringFromAbout || preparingReturn) return
    if (history.state?.projectReturn && document.querySelector('.project-transition[data-returning]')) {
      const landed = () => setEnteringFromAbout(false)
      window.addEventListener('project-landing-complete', landed, { once: true })
      return () => window.removeEventListener('project-landing-complete', landed)
    }
    const timer = window.setTimeout(() => setEnteringFromAbout(false), 440)
    return () => window.clearTimeout(timer)
  }, [enteringFromAbout, preparingReturn])

  useEffect(() => {
    if (focusTrigger && phase === 'prompt') triggerRef.current?.focus({ preventScroll: true })
  }, [focusTrigger, phase])

  useEffect(() => {
    if (phase === 'idle' && focusOnReveal.current) {
      focusOnReveal.current = false
      ghostRef.current?.focus({ preventScroll: true })
    }
  }, [phase, ghostRef])

  const summon = contextSafe((event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget
    const arrow = arrowRef.current
    const hint = hintRef.current
    const dot = dotRef.current
    const stage = stageRef.current
    const slot = landingRef.current
    const ghost = ghostRef.current
    if (phase !== 'prompt' || !arrow || !hint || !dot || !stage || !slot || !ghost) return

    const profile = profileRef.current
    const outline = outlineRef.current

    focusOnReveal.current = event.detail === 0
    settledVisit.current = false
    const promptParts = [button, arrow, hint]

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onPhaseChange('idle')
      return
    }

    const { origin, offsets } = getPromptGeometry(promptParts)
    const landing = getGhostLanding(slot, stage)
    const { floor, pool, aboveInk, belowInk } = getInkMotion(stage, dot, restingOffset)
    onPhaseChange('summoning')
    const timeline = gsap.timeline({ onComplete: () => onPhaseChange('idle') })
    timeline
      .to(promptParts, {
        x: (index) => offsets[index].x,
        y: (index) => offsets[index].y,
        scale: 0.06,
        duration: 0.25,
        ease: 'power3.in',
      }, 0)
      .to(promptParts, { autoAlpha: 0, duration: 0.055 }, 0.195)
      .set(dot, { autoAlpha: 1, scale: 0.85 }, 0.235)
      .to(dot, { scale: 1.25, duration: 0.07, ease: 'power2.out' }, 0.24)
      .to(dot, { y: floor, scaleX: 0.82, scaleY: 1.55, duration: 0.145, ease: 'power2.in' }, 0.31)
      .to(dot, { ...inkImpact, duration: 0.045, ease: 'power2.out' }, 0.455)
      .to(dot, { ...pool, duration: 0.16, ease: 'power2.out' }, 0.5)
      .set(stage, { display: 'block', x: origin.x - landing.x, y: origin.y - landing.y + restingOffset }, riseAt)
      .fromTo(ghost, belowInk, { ...aboveInk, duration: riseDuration, ease: inkRiseEase, immediateRender: false }, riseAt)
      .set(ghost, { clearProps: 'clipPath,transform' }, riseAt + riseDuration)
      .to(dot, { ...inkBead, duration: inkSqueezeDuration, ease: 'sine.inOut' }, inkCloseAt)
      .to(dot, { scale: 0, duration: inkPinchDuration, ease: 'power2.in' }, inkCloseAt + inkSqueezeDuration)
      .set(dot, { display: 'none' }, inkCloseAt + inkSqueezeDuration + inkPinchDuration)

    addFireSequence(timeline, {
      stage, ghost, palm: palmRef.current!, effects: effectsRef.current!, profile: profile!, outline: outline!,
      origin, landing, restingOffset, drawAt: riseAt + riseDuration * inkRiseTimeAt(0.35),
      clearAt: inkCloseAt, flight: flightAvailable ? flightRef.current : null,
    })
  })

  useGSAP(() => {
    if (phase !== 'returning') return

    const button = triggerRef.current!
    const arrow = arrowRef.current!
    const hint = hintRef.current!
    const stage = stageRef.current!
    const dot = dotRef.current!
    const ghost = ghostRef.current!
    const profile = profileRef.current!
    const outline = outlineRef.current!
    const frame = outline.ownerSVGElement!
    const flight = flightAvailable ? flightRef.current : null
    setWandHeld(false)
    const promptParts = [button, arrow, hint]

    const animatedElements = [
      ...promptParts, stage, dot, ghost, profile, frame, flightRef.current,
    ]
    gsap.set(animatedElements, { clearProps: 'all' })
    gsap.set(outline, { attr: { 'stroke-dashoffset': 1 } })

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onPhaseChange('prompt')
      return
    }

    const { origin, offsets } = getPromptGeometry(promptParts)
    const landing = getGhostLanding(landingRef.current!, stage)
    const { floor, pool, aboveInk, belowInk } = getInkMotion(stage, dot, restingOffset)
    const profileTop = profile.getBoundingClientRect().top
    const homeX = origin.x - landing.x
    const homeY = origin.y - landing.y + restingOffset
    const timeline = gsap.timeline({ onComplete: () => onPhaseChange('prompt') })

    timeline
      .set(promptParts, {
        x: (index) => offsets[index].x,
        y: (index) => offsets[index].y,
        scale: 0.06,
        autoAlpha: 0,
      }, 0)
      .set(stage, { display: 'block', x: 0, y: 0 }, 0)
      .set(profile, { y: -profileTop - profile.offsetHeight - 72, rotation: -9 }, 0)
      .set(frame, { autoAlpha: 1 }, 0)
      .set(outline, { attr: { 'stroke-dashoffset': 0 } }, 0)
    if (flight) {
      timeline
        .set(ghost, { autoAlpha: 0 }, 0)
        .set(flight, { autoAlpha: 1 }, 0)
        .set(flight, { autoAlpha: 0 }, 0.37)
        .set(ghost, { autoAlpha: 1 }, 0.37)
    }

    timeline
      .to(stage, { x: homeX * 0.53, y: homeY * 0.5 - 25, rotation: -8, duration: 0.16, ease: 'sine.in' }, 0)
      .to(stage, { x: homeX, y: homeY, rotation: 0, duration: 0.21, ease: 'power2.out' }, 0.16)
      .to(profile, { y: 5, rotation: 1.3, duration: 0.43, ease: 'power2.inOut' }, 0.09)
      .to(profile, { y: 0, rotation: 0, duration: 0.17, ease: 'power2.out' }, 0.52)
      .to(outline, { attr: { 'stroke-dashoffset': 1 }, duration: 0.28, ease: 'sine.inOut' }, 0.46)

    const dotAt = 0.825
    timeline
      .set(dot, { x: pool.x, y: floor, scale: 0, autoAlpha: 1 }, 0.44 - inkPinchDuration - inkSqueezeDuration)
      .to(dot, { ...inkBead, duration: inkPinchDuration, ease: 'power2.out' }, 0.44 - inkPinchDuration - inkSqueezeDuration)
      .to(dot, { ...pool, duration: inkSqueezeDuration, ease: 'sine.inOut' }, 0.44 - inkSqueezeDuration)
      .fromTo(ghost, aboveInk, { ...belowInk, duration: 0.31, ease: 'power2.in', immediateRender: false }, 0.44)
      .set(stage, { autoAlpha: 0 }, 0.75)
      .to(dot, { ...inkImpact, x: 0, duration: 0.075, ease: 'power2.in' }, 0.75)
      .to(dot, { y: 0, scaleX: 1, scaleY: 1, duration: 0.16, ease: 'power2.out' }, dotAt)
      .to(dot, { autoAlpha: 0, scale: 0.6, duration: 0.11 }, dotAt + 0.16)
      .to(promptParts, {
        x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 0.24, ease: 'power2.out', stagger: 0.055,
      }, dotAt + 0.16)
      .set(animatedElements, { clearProps: 'all' })
    timeline.progress(0)
  }, { scope: rootRef, dependencies: [phase] })

  return (
    <div ref={rootRef} className={styles.helper} data-helper-phase={phase}
      data-about-arrival={enteringFromAbout && !preparingReturn && !history.state?.projectReturn} style={artworkStyles}>
      <div className={styles.helperAnchor}>
        <button
          ref={triggerRef}
          type="button"
          className={styles.helperLabel}
          aria-describedby={phase === 'prompt' ? 'helper-hint' : undefined}
          disabled={phase !== 'prompt'}
          onClick={summon}
        >
          Helper
        </button>
        <span ref={dotRef} className={styles.helperDot} aria-hidden="true" />
      </div>
      <div className={styles.helperScene} onDragStart={event => event.preventDefault()}>
        <div className={styles.helperSceneLayout}>
          <div ref={landingRef} data-helper-landing="" className={styles.helperLandingSlot}>
            <div ref={stageRef} className={styles.helperGhost} aria-hidden={phase !== 'idle'}>
              <div className={styles.ghostBody} data-wand-held={phase === 'idle' && wandHeld}>
                <div ref={heldPoseRef} className={styles.ghostHeldPose} data-wand-art="" data-reaching="true" data-lowered="true" aria-hidden="true">
                  <GhostWithWand atReady />
                </div>
                <div className={styles.ghostArt}>
                  <img
                    ref={ghostRef}
                    {...ghostImage('ghost')}
                    alt="Pocket Ghost, a smiling little ghost with a wand"
                    width={1254}
                    height={1254}
                    tabIndex={-1}
                  />
                  <img
                    ref={flightRef}
                    className={styles.ghostFlight}
                    {...ghostImage('flight')}
                    alt=""
                    aria-hidden="true"
                    width={1254}
                    height={1254}
                  />
                  <div className={styles.ghostEyes} hidden={!punchAvailable} aria-hidden="true">
                    <img ref={punchRef} {...ghostImage('punch')} alt="" width={1254} height={1254} />
                  </div>
                </div>
                {(phase === 'prompt' || phase === 'summoning') && <FirePalm palmRef={palmRef} />}
              </div>
            </div>
          </div>
          <HelperSpell active={phase === 'idle' && !enteringFromAbout} settled={settledVisit.current}
            prepare={phase === 'prompt' || preparingReturn || (enteringFromAbout && history.state?.projectReturn === true)}
            summoning={phase === 'summoning'} heldPose={heldPoseRef} onWandHeld={setWandHeld} />
        </div>
        {(phase === 'prompt' || phase === 'summoning') && <FireEffects effectsRef={effectsRef} />}
      </div>
      <div className={styles.helperHint} aria-hidden={phase !== 'prompt'}>
        <svg ref={arrowRef} className={styles.helperArrow} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
          <path
            d="M58 39C41 39 22 33 8 8M9 23L8 8L21 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span ref={hintRef} id="helper-hint">click helper to explore!</span>
      </div>
    </div>
  )
}
