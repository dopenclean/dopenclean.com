import { StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BsEnvelopeFill, BsFacebook, BsGithub, BsTelegram } from 'react-icons/bs'
import { HelperGhost, type HelperPhase } from './helper-ghost'
import { About } from './about'
import { Projects } from './projects'
import './fonts.css'
import styles from './index-header.module.css'

const heading = 'dopenclean'
const subtitle = 'Software Engineer'
const indexPath = import.meta.env.BASE_URL
const helperPath = `${indexPath}helper`
const sceneHistoryId = performance.timeOrigin
const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/dopenclean', Icon: BsGithub },
  { label: 'Facebook', href: 'https://facebook.com/dopenclean', Icon: BsFacebook },
  { label: 'Telegram', href: 'https://t.me/dopenclean', Icon: BsTelegram },
  { label: 'Email', href: 'mailto:dopenclean@gmail.com', Icon: BsEnvelopeFill },
]

function isHelperPath() {
  const path = window.location.pathname.replace(/\/$/, '')
  return path === helperPath || path === `${helperPath}.html`
}

function IndexHeader() {
  const photoRef = useRef<HTMLImageElement>(null)
  const ghostRef = useRef<HTMLImageElement>(null)
  const punchRef = useRef<HTMLImageElement>(null)
  const flightRef = useRef<HTMLImageElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const outlineRef = useRef<SVGRectElement>(null)
  const [assets, setAssets] = useState<{ photo: boolean; ghost: boolean; punch: boolean; flight: boolean } | null>(null)
  const [helperPhase, setHelperPhase] = useState<HelperPhase>(() => isHelperPath() ? 'idle' : 'prompt')
  const [focusHelper, setFocusHelper] = useState(false)
  const interactionLocked = helperPhase === 'summoning' || helperPhase === 'returning'
  const hasLanded = helperPhase === 'idle'

  function changePhase(phase: HelperPhase) {
    if (phase === 'summoning') setFocusHelper(false)

    if (phase === 'idle' && !isHelperPath()) {
      window.history.pushState({ helperScene: sceneHistoryId }, '', helperPath + window.location.search)
    }

    if (phase === 'prompt' && isHelperPath()) {
      if (window.history.state?.helperScene === sceneHistoryId) {
        window.history.back()
      } else {
        window.history.replaceState(null, '', indexPath + window.location.search)
      }
    }

    setHelperPhase(phase)
  }

  useEffect(() => {
    const onPopState = () => {
      if (isHelperPath() && helperPhase === 'prompt' && assets?.ghost !== false) {
        setHelperPhase('idle')
      } else if (!isHelperPath() && helperPhase === 'idle') {
        setFocusHelper(false)
        setHelperPhase('returning')
      }
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [helperPhase, assets?.ghost])

  useLayoutEffect(() => {
    if (!interactionLocked) return

    const root = document.documentElement
    const previousOverflowX = root.style.overflowX
    const previousOverflowY = root.style.overflowY
    const previousPadding = root.style.paddingInlineEnd
    const previousScrollbarWidth = root.style.getPropertyValue('--locked-scrollbar-width')
    const scrollbarWidth = window.innerWidth - root.clientWidth

    if (scrollbarWidth > 0) {
      const padding = getComputedStyle(root).paddingInlineEnd
      root.style.paddingInlineEnd = `calc(${padding} + ${scrollbarWidth}px)`
      root.style.setProperty('--locked-scrollbar-width', `${scrollbarWidth}px`)
    }
    root.style.overflow = 'hidden'

    return () => {
      root.style.overflowX = previousOverflowX
      root.style.overflowY = previousOverflowY
      root.style.paddingInlineEnd = previousPadding
      root.style.setProperty('--locked-scrollbar-width', previousScrollbarWidth)
    }
  }, [interactionLocked])

  useEffect(() => {
    const photo = photoRef.current
    const ghost = ghostRef.current
    const punch = punchRef.current
    const flight = flightRef.current
    if (!photo || !ghost || !punch || !flight) return

    const fonts = getComputedStyle(document.documentElement)
    let active = true

    void Promise.allSettled([
      document.fonts.load(`700 2em ${fonts.getPropertyValue('--font-heading')}`, heading),
      document.fonts.load('400 1em "The Last Shuriken"'),
      document.fonts.load('400 1em "Bubble Sans"'),
      photo.decode(),
      ghost.decode(),
      punch.decode(),
      flight.decode(),
    ]).then(([,,, photoResult, ghostResult, punchResult, flightResult]) => {
      if (active) {
        if (ghostResult.status === 'rejected' && isHelperPath()) {
          window.history.replaceState(null, '', indexPath + window.location.search)
          setHelperPhase('prompt')
        }
        setAssets({
          photo: photoResult.status === 'fulfilled',
          ghost: ghostResult.status === 'fulfilled',
          punch: punchResult.status === 'fulfilled',
          flight: flightResult.status === 'fulfilled',
        })
      }
    })

    return () => {
      active = false
    }
  }, [])

  return (
    <header className={styles.header} data-loading={assets === null} data-landed={hasLanded} inert={interactionLocked}>
      {assets && hasLanded && (
        <button type="button" className={`helperTypography ${styles.backButton}`} onClick={(event) => {
          setFocusHelper(event.detail === 0)
          setHelperPhase('returning')
        }}>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M16.5 10h-13m5-5-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Back</span>
        </button>
      )}
      <div ref={profileRef} className={styles.dopenclean} data-profile-landed={hasLanded} inert={hasLanded}>
        <svg className={styles.profileOutline} aria-hidden="true" focusable="false">
          <rect
            ref={outlineRef}
            width="100%"
            height="100%"
            rx="8"
            pathLength="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeDasharray="1 1"
            strokeDashoffset="1"
          />
        </svg>
        {assets?.photo !== false && (
          <img
            ref={photoRef}
            className={styles.photo}
            src={`${import.meta.env.BASE_URL}pf.webp`}
            alt={`Portrait of ${heading}`}
            width={1000}
            height={1000}
          />
        )}
        <div>
          <h1 className={styles.heading}>{heading}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <nav className={styles.socials} aria-label="Social and contact links">
            {socialLinks.map(({ label, href, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon aria-hidden="true" focusable="false" />
              </a>
            ))}
          </nav>
        </div>
      </div>
      {assets?.ghost !== false && (
        <HelperGhost
          ghostRef={ghostRef}
          punchRef={punchRef}
          flightRef={flightRef}
          profileRef={profileRef}
          outlineRef={outlineRef}
          punchAvailable={assets?.punch === true}
          flightAvailable={assets?.flight === true}
          focusTrigger={focusHelper && assets?.ghost === true}
          phase={helperPhase}
          onPhaseChange={changePhase}
        />
      )}
    </header>
  )
}

const container = document.getElementById('root')

if (!container) {
  throw new Error('Missing React root element')
}

const root = createRoot(container)
const currentSection = () => location.pathname.match(/\/(about|projects)(?:\.html)?\/?$/)?.[1]
let section = currentSection()

function renderPage(arrival = false, prepare = false, foldingIn = false) {
  section = currentSection()
  document.title = section === 'about' ? 'What I Do | dopenclean' : section === 'projects' ? 'Projects | dopenclean' : 'dopenclean'
  root.render(<StrictMode>
    {(!section || foldingIn) && <div hidden={foldingIn}><IndexHeader /></div>}
    {(section === 'about' || prepare) && <div data-preparing-about={prepare || undefined} inert={prepare}>
      <About fromHelper={arrival || prepare} />
    </div>}
    {section === 'projects' && <Projects />}
  </StrictMode>)
}

window.addEventListener('prepare-about', () => renderPage(false, true))
window.addEventListener('scene-navigation', event => renderPage(true, false, (event as CustomEvent).detail?.foldingIn))
// Release Helper's completed animation timelines after the last moving cel.
window.addEventListener('project-fold-complete', () => {
  if (currentSection() === 'projects') renderPage()
})
window.addEventListener('popstate', () => {
  if (section && isHelperPath() && !container.inert) {
    const back = container.querySelector<HTMLAnchorElement>('a[data-scene-back]')
    if (back && !back.closest('[hidden]')) {
      back.click()
      return
    }
  }
  if (section !== currentSection()) renderPage()
})
renderPage()
