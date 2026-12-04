import { useEffect, useRef, useState } from 'react'

import mapBackdrop from './kds-route-map.svg?no-inline'

const root = import.meta.env.BASE_URL + 'projects/kds-storefront/'
const languages = [
  ['TypeScript', 55.7, '#80b4ff'], ['Python', 40.9, '#69dbc9'], ['JavaScript', 1.5, '#ffcd73'],
  ['CSS', 1.3, '#d3a4ff'], ['HTML', .5, '#ff9f92'],
] as const
const poster = root + 'wide-arrival.webp'

export function prepareStorefront() {
  return Promise.allSettled([poster, mapBackdrop].map(src => {
    const image = new Image()
    image.src = src
    return image.decode()
  }))
}

export function Storefront() {
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const reel = video.current
    const open = () => {
      if (reel && autoplay && reel.readyState >= 1 && reel.paused) void reel.play().catch(() => {})
    }
    reel?.addEventListener('window-open',open)
    return () => reel?.removeEventListener('window-open',open)
  }, [autoplay])
  return <article className="kds-reading" aria-labelledby="shop-title">
    <div className="shop-screen" data-window-frame>
      {failed ? <img src={poster} alt="The KDS delivery van arriving on a Yangon street"/> :
        <video ref={video} muted playsInline loop preload="auto" poster={poster}
          aria-label="KDS delivery van arrival, cargo flight, and doorstep handoff"
          src={root + 'wide-delivery.mp4'} onLoadedMetadata={e => {
            if (autoplay && !e.currentTarget.closest('[data-window-cast]')) void e.currentTarget.play().catch(() => {})
          }}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)}/>}
        {!failed && <button className="shop-play" aria-label={playing ? 'Pause recording' : 'Play recording'}
          onClick={() => { if (video.current?.paused) void video.current.play().catch(() => {}); else video.current?.pause() }}>
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="currentColor">
            {playing ? <><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></>
              : <path d="M7 4.6a1 1 0 0 1 1.5-.85l12 7.4a1 1 0 0 1 0 1.7l-12 7.4A1 1 0 0 1 7 19.4Z"/>}
          </svg></button>}
    </div>
    <div className="shop-details">
      <header className="shop-heading"><h1 id="shop-title" tabIndex={-1}>KDS Online Shop</h1>
        <p>A scroll-driven 3D storefront that follows a parcel from Seoul to Yangon.</p>
        <a href="https://kdsonlineshop.org/" target="_blank" rel="noopener noreferrer">Visit website ↗</a></header>
      <section className="shop-stack" aria-label="Tech stack"><h2>Tech stack</h2>
        <ul className="shop-tools">{['Three.js', 'React Three Fiber', 'GSAP', 'Next.js', 'Blender'].map(tool => <li key={tool}>{tool}</li>)}</ul>

        <div className="shop-language-bar" aria-hidden="true">{languages.map(([label, share, color]) =>
          <i key={label} style={{flexGrow:share, background:color}}/>)}</div>
        <ul className="shop-languages" aria-label="Source languages by byte count">{languages.map(([label, share, color]) => <li key={label}><i style={{background:color}}/><span>{label}</span><span className="shop-share">{share}%</span></li>)}</ul>
      </section>
    </div>
  </article>
}
