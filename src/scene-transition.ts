import { effectPixelRatio } from './draw-frames'
import { commitScene } from './scene-history'
import './scene-transition.css'
import { drawFrames } from './draw-frames'
import { breakLens } from './lens-break'
import { smokeIntoAbout } from './about-smoke'

export const cameraPose = `<svg class="camera-pose" viewBox="0 0 512 512" aria-hidden="true">
  <g fill="#fdfdfd" stroke="#101010" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M141 142C125 149 128 122 149 100C195 49 280 47 334 97C380 137 388 192 378 243C366 310 378 367 407 405Q421 430 391 426Q365 422 350 433Q329 452 304 437Q284 425 261 440Q239 455 214 437Q195 425 178 438Q159 449 140 434Q128 425 106 429Q90 429 102 411C133 367 145 324 138 288C124 240 118 186 141 142Z"/>
    <path d="M375 273Q401 267 407 291Q411 316 390 319Q370 318 365 301"/>
    <path d="M190 301Q206 273 234 275Q262 280 258 303Q250 330 224 326L199 340"/>
    <path d="M177 385Q172 402 160 410M302 387Q305 407 317 413" fill="none" stroke-width="5"/>
  </g>
  <g fill="#111"><ellipse cx="205" cy="200" rx="15" ry="23"/><ellipse cx="303" cy="200" rx="15" ry="23"/></g>
  <g fill="white"><ellipse cx="208" cy="193" rx="5" ry="8"/><ellipse cx="300" cy="193" rx="5" ry="8"/></g>
  <path d="M238 224Q254 243 271 222M173 222l-5 8m14-7-4 7m149-8 5 8" fill="none" stroke="#161616" stroke-width="6" stroke-linecap="round"/>
  <path d="M242 294l15-26 11 5-15 28Z" fill="#252025" stroke="#111" stroke-width="4"/>
  <circle data-muzzle="" cx="262" cy="270" r="7" fill="#ffabd8" stroke="#692e51" stroke-width="3"/>
</svg>`

async function shootAtCamera(ghost: HTMLElement, layer: HTMLElement, enter: () => void) {
  await ghost.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg) scale(.97)' }],
    { duration: 130, easing: 'ease-in' }).finished
  ghost.insertAdjacentHTML('beforeend', cameraPose)
  ghost.classList.add('facing-camera')
  const muzzle = ghost.querySelector('[data-muzzle]')!.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  canvas.className = 'camera-lightning'
  const w = layer.clientWidth
  const h = layer.clientHeight
  const dpr = effectPixelRatio(1.5)
  canvas.width = Math.ceil(w*dpr)
  canvas.height = Math.ceil(h*dpr)
  layer.append(canvas)
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr,dpr)
  const mx = muzzle.left + muzzle.width/2
  const my = muzzle.top + muzzle.height/2
  function noise(seed: number) {
    const n = Math.sin(seed*91.71)*43758.5453
    return n-Math.floor(n)
  }
  // Each exposure gets new kinks. Keep the electrodes fixed so forks still
  // read as one discharge as the leader advances toward the lens.
  function arc(ax: number, ay: number, bx: number, by: number, seed: number, weight: number) {
    const dx = bx-ax, dy = by-ay
    const length = Math.max(1,Math.hypot(dx,dy))
    const segments = Math.max(5, Math.min(22, Math.ceil(length/14)))
    const ink = new Path2D()
    ink.moveTo(ax,ay)
    for (let j=1; j<=segments; j++) {
      const u = j/segments
      const kink = (noise(seed+j)-.5)*Math.sin(Math.PI*u)*Math.min(48,length*.55)
      const px=ax+dx*u-dy/length*kink, py=ay+dy*u+dx/length*kink
      ink.lineTo(px,py)
      if (j%4===2) {
        const side = noise(j+seed+17)>.5 ? 1 : -1
        ink.lineTo(px+dx*.06-dy*.09*side,py+dy*.06+dx*.09*side)
        ink.lineTo(px+dx*.04-dy*.18*side,py+dy*.04+dx*.18*side)
        ink.moveTo(px,py)
      }
    }
    ctx.strokeStyle = '#bd287e'
    ctx.lineWidth = weight*2.8
    ctx.stroke(ink)
    ctx.strokeStyle = '#ff9ed7'
    ctx.lineWidth = weight
    ctx.stroke(ink)
  }
  await drawFrames(680,t => {
    ctx.clearRect(0,0,w,h)
    const cel = Math.floor(t*16)
    const strike = Math.max(0,(t-.50)*2)
    const headX = mx+(w*.52-mx)*strike
    const headY = my+(h*.48-my)*strike-35*Math.sin(strike*Math.PI)
    for (let i=0;i<6;i++) {
      const a = i*2.4+noise(cel+i)*.8
      const span = (10+noise(cel*7+i)*24)*Math.min(1,t*9)
      arc(mx,my,mx+Math.cos(a)*span,my+Math.sin(a)*span,cel*19+i,1.15)
    }
    if (strike>0) {
      arc(mx,my,headX,headY,cel*53,2+strike*3)
      for (let i=0;i<7;i++) {
        const a = i*.898+noise(i)*.45
        const span = (12+Math.hypot(w,h)*.48*strike**2.8)*(.55+.45*noise(i+1))
        arc(headX,headY,headX+Math.cos(a)*span,headY+Math.sin(a)*span,cel*37+i,1.5+strike)
      }
    }
  })
  await breakLens(ctx, w, h, { x: w * .52, y: h * .48 }, enter)

}

export async function castBetweenScenes(
  ghost: HTMLElement,
  target: HTMLElement,
  destination: string,
  direction: 'about' | 'helper',
) {
  const url = new URL(destination, location.href)
  const startUrl = location.href
  function enter() {
    if (location.href !== startUrl) throw new Error('Scene navigation interrupted')
    commitScene(url, direction === 'helper', direction === 'helper')
    window.dispatchEvent(new Event('scene-navigation'))
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    enter()
    return
  }

  const page = document.getElementById('root')!
  const layer = document.createElement('div')
  layer.className = 'scene-transition'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  page.inert = true
  try {
    if (direction === 'helper') {
      await shootAtCamera(ghost, layer, enter)
      return
    }
    const grip = ghost.querySelector<SVGGElement>('svg > g[transform]')
    const wand = grip?.querySelector<SVGGElement>('g')
    const matrix = grip?.getScreenCTM()
    if (!wand || !matrix) {
      enter()
      return
    }

    const bounds = target.getBoundingClientRect()
    const endX = bounds.left + bounds.width / 2
    const endY = bounds.top + bounds.height / 2
    const aimTarget = new DOMPoint(endX, endY).matrixTransform(matrix.inverse())
    const radians = Math.atan2(aimTarget.y, aimTarget.x)
    const angle = radians * 180 / Math.PI + 90
    const aim = 236 + (((angle - 236 + 540) % 360) - 180)
    const orb = document.createElement('div')
    orb.className = 'scene-projectile'
    orb.innerHTML = `<svg viewBox="-24 -28 48 48"><path fill="#176640" d="M-14 9Q-21 1-12-12Q-12-6-7-6Q4-15 1-25Q16-18 11-8Q16-8 18-13Q24 4 12 13Q-2 21-14 9Z"/><path fill="#aeff8c" d="M-8 8Q-12 3-4-6Q-4-1 0-2Q5-7 5-11Q15 3 7 10Q0 15-8 8Z"/></svg>`
    layer.append(orb)
    const aimAnimation = wand.animate([
      { transform: 'rotate(236deg)' },
      { transform: `rotate(${aim}deg)` },
    ], { duration: 290, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
    await aimAnimation.finished
    wand.setAttribute('transform', `rotate(${angle})`)
    aimAnimation.cancel()
    const tip = new DOMPoint(0, -218).matrixTransform(wand.getScreenCTM()!)
    wand.classList.add('scene-wand-glow', `scene-wand-glow--${direction}`)

    const at = (x: number, y: number, scale: number) => `translate(${x}px,${y}px) scale(${scale})`
    await orb.animate([
      { transform: at(tip.x, tip.y, 0.05) },
      { transform: at(tip.x, tip.y, 0.9) },
    ], { duration: 220, fill: 'forwards' }).finished
    await smokeIntoAbout(layer, orb, tip, ghost, target, enter)
  } catch {
    if (location.href === startUrl) enter()
  } finally {
    layer.remove()
    page.inert = false
  }
}
