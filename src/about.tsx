import { useLayoutEffect, useRef, useState } from 'react'
import './fonts.css'
import './about.css'
import { GhostWithWand } from './helper-spell'
import { castBetweenScenes } from './scene-transition'
import { traverseToHelper } from './scene-history'

export function About({ fromHelper }: { fromHelper: boolean }) {
  const ghost = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLElement>(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const images = Array.from(ghost.current!.querySelectorAll('img'))
    void Promise.allSettled([
      document.fonts.load('400 1em "The Last Shuriken"', 'What I Do'),
      document.fonts.load('400 1em "Bubble Sans"', 'Lorem ipsum'),
      ...images.map(image => image.decode()),
    ]).then(() => setReady(true))
  }, [])

  useLayoutEffect(() => {
    if (ready) window.dispatchEvent(new Event('about-ready'))
  }, [ready])

  return (
    <main className="about helperTypography" data-from-helper={fromHelper} hidden={!ready}>
      <a data-scene-back="" className="about-back" href={`${import.meta.env.BASE_URL}helper`} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (traverseToHelper()) return
        void castBetweenScenes(ghost.current!, copy.current!, event.currentTarget.href, 'helper')
      }}>← Back</a>
      <div className="manga-spread">
        <div className="manga-illustration" aria-hidden="true">
          <div className="manga-ghost" ref={ghost} data-wand-art="" data-reaching="true" data-lowered="true">
            <GhostWithWand atReady />
          </div>
          <span className="manga-spark" />
        </div>
        <article className="manga-copy" ref={copy}>
          <h1>What I Do</h1>
          <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
          <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
        </article>
      </div>
    </main>
  )
}

