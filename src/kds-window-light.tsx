import { useEffect, useRef } from 'react'

// Positions are in bay coordinates. Portrait screens see a smaller slice of the
// same room. A negative delay starts each mote partway through its drift.
const dust = [
  {x:128,y:388}, {x:219,y:516}, {x:308,y:338}, {x:435,y:454},
  {x:498,y:599}, {x:562,y:314}, {x:629,y:481}, {x:677,y:626},
  {x:778,y:268}, {x:845,y:560}, {x:919,y:397}, {x:1042,y:548},
  {x:1136,y:302}, {x:1224,y:413}, {x:1287,y:508},
]

// The overlay uses the freight bay's 1440 x 900 drawing coordinates. Each bank
// contains only the surfaces visible to light from its own side window.
export function BayLightning({active}: {active: boolean}) {
  const art = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!active) return
    const banks = Array.from(art.current!.querySelectorAll<SVGGElement>('[data-window]'))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let timer: number
    let current: Animation | undefined
    function schedule() {
      if (motion.matches || document.hidden) return
      timer = window.setTimeout(strike, 100 + Math.random()*2400)
    }
    function strike() {
      const bank = banks[Math.floor(Math.random()*banks.length)]
      const peak = .32 + Math.random()*.14
      const length = 205 + Math.random()*110
      current = bank.animate([
        {opacity:0, offset:0}, {opacity:peak, offset:.09},
        {opacity:peak*.94, offset:.21}, {opacity:peak*.16, offset:.32}, {opacity:peak*.59, offset:.49},
        {opacity:0, offset:1},
      ], {duration:length, easing:'linear'})
      current.onfinish = schedule
    }
    function stop() {
      clearTimeout(timer)
      if(current) { current.onfinish=null; current.cancel() }
    }
    function refresh() { stop(); schedule() }
    schedule()
    motion.addEventListener('change',refresh)
    document.addEventListener('visibilitychange',refresh)
    return () => {
      stop()
      motion.removeEventListener('change',refresh)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[active])
  return <svg ref={art} className="kds-window-light" aria-hidden="true" focusable="false" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="kds-window-spill"><stop stopColor="#a1def7"/><stop offset=".68" stopColor="#a3cde3" stopOpacity=".72"/><stop offset="1" stopColor="#adcbe5" stopOpacity="0"/></linearGradient>
      <g id="kds-lit-crate">
        <path fill="#c7e8ff" d="m0 15 104-15 55 15-102 18z"/>
        <path fill="#87b5d2" d="m0 17 56 18v24L0 31z"/>
        <path fill="#e6f7ff" d="m0 15 57 16 102-17v2L57 35 0 17z"/>
        <path fill="#8dbdd8" d="m57 35 3-1v32l-3 10z"/>
      </g>
    </defs>
    {[false,true].map(right=><g key={String(right)} transform={right?'translate(1440 0) scale(-1 1)':undefined}>
      <g data-window="wall" opacity="0">
        <path fill="#98c8e4" d={right?'M20 184l105 51v328L20 607z':'M20 217l128 44v310L20 614z'}/>
        <path fill="url(#kds-window-spill)" d="M190 231L890 398 865 468 190 311ZM190 332L805 474 771 542 190 400Z"/>
        <path fill="#b2dcf6" d="m0 155 284 71-8 2L0 161z" />
        <path fill="url(#kds-window-spill)" d={right?'M0 60l246 142 575 2-44 23-534-14L0 74z':'M0 110l278 93 543 1-44 23-509-16L0 120z'}/>
        <path fill="#d9f2ff" d={right?'M53 86l192 115 244 2-25 3-221-1z':'M62 131l216 72 210 1-26 3-186-1z'}/>
      </g>
      <g data-window="floor" opacity="0">
        <path fill="url(#kds-window-spill)" d="M74 725L308 584 900 595 531 751ZM85 761L500 748 339 836 17 841Z"/>
        <path fill="#b9e6ff" d="m-12 819 314-219 4 1L0 823z"/>
        {right ? <use href="#kds-lit-crate" transform="translate(-21 544) scale(1.32)"/> :
          <><use href="#kds-lit-crate" transform="translate(-41 533) scale(1.48)"/>
          <use href="#kds-lit-crate" transform="translate(59 553) scale(.96)"/></>}
      </g>
    </g>)}
    <g fill="#d6e2ea">
      {dust.map(({x,y},i)=>{
        const depth = (i*7 % 11)/10
        const direction = x<720 ? 1 : -1
        const scale = .7 + depth*.55
        return <g key={x} transform={`translate(${x} ${y}) scale(${direction*scale} ${scale})`} opacity={.17+depth*.19}>
          <ellipse className="kds-dust-mote" rx={.96+depth*.45} ry={.71+depth*.33}
            style={{animationDuration:`${(13+(i*5%12))*.8}s`, animationDelay:`-${(i*3.71)%19}s`}}/>
        </g>
      })}
    </g>
  </svg>
}
