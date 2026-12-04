import { drawFrames } from './draw-frames'
import { drawContactSmoke } from './contact-smoke'

type Point = { x: number; y: number }

// Adjacent pieces share the same broken edge, including its little doglegs.
function lensPieces(center: Point, radius: number) {
  const spokes = Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5 + .13 * Math.sin(i * 4)
    return [0, .08, .15, .22, .36, .49, .68, 1].map((distance, j) => {
      const turn = angle + .19 * Math.sin(i * 7 + j * 2.5)
      return { x: Math.cos(turn) * distance * radius, y: Math.sin(turn) * distance * radius }
    })
  })
  return spokes.map((edge, i) => {
    const next = spokes[(i + 1) % spokes.length]
    const sector = new Path2D()
    sector.moveTo(center.x, center.y)
    for (const p of [...edge, ...next.slice().reverse()]) sector.lineTo(center.x + p.x, center.y + p.y)
    sector.closePath()
    const crack = new Path2D()
    crack.moveTo(center.x, center.y)
    for (const p of edge) crack.lineTo(center.x + p.x, center.y + p.y)
    return { sector, crack }
  })
}

// A scalloped pressure front. Its curls travel as it opens around the landing.
function pressureFront(center: Point, radius: number, time: number) {
  const path = new Path2D()
  for (let i = 0; i <= 180; i++) {
    const angle = i * Math.PI / 90
    const wave = 1 + .045 * Math.sin(angle * 7 + time * 3) + .025 * Math.cos(angle * 13 - time * 4)
    const x = center.x + radius * wave * Math.cos(angle)
    const y = center.y + radius * wave * Math.sin(angle)
    if (i === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  path.closePath()
  return path
}

export async function breakLens(ctx: CanvasRenderingContext2D, width: number, height: number,
  impact: Point, enter: () => void) {
  const exposure = document.createElement('canvas')
  exposure.width = ctx.canvas.width
  exposure.height = ctx.canvas.height
  exposure.getContext('2d')!.drawImage(ctx.canvas, 0, 0)
  const radius = Math.hypot(width, height) * 1.2
  const pieces = lensPieces(impact, radius)
  const colors = ['#ee8abb', '#f5a3cb', '#f39bc6', '#f8b3d6', '#f095c0']
  function drawGlass() {
    // An opaque undercoat seals antialiased seams between adjacent inked pieces.
    ctx.fillStyle = colors[0]
    ctx.fillRect(0, 0, width, height)
    pieces.forEach(({ sector, crack }, i) => {
      ctx.fillStyle = colors[i % colors.length]
      ctx.fill(sector)
      ctx.lineWidth = 1.8
      ctx.strokeStyle = '#dc6da6'
      ctx.stroke(crack)
    })
  }
  await drawFrames(430, t => {
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(exposure, 0, 0, width, height)
    const reach = radius * (t * t * .48 + t * .52)
    ctx.save()
    ctx.clip(pressureFront(impact, reach + Math.sin(t * Math.PI) * 55, t))
    ctx.strokeStyle = '#ba377e'
    ctx.lineWidth = 3
    pieces.forEach(({ crack }) => ctx.stroke(crack))
    ctx.restore()
    ctx.save()
    ctx.clip(pressureFront(impact, reach, t))
    drawGlass()
    ctx.restore()
    drawContactSmoke(ctx, impact.x, impact.y, 34, t, 4, 'pink')
  })
  enter()
  // Keep the lens covered until the destination has measured its landing slot
  // and decoded its character art, even with a cold asset cache.
  const root = document.getElementById('root')!
  const ready = () => root.querySelector<HTMLElement>('header[data-loading="false"]')
  const header = ready() || await new Promise<HTMLElement>(resolve => {
    const observer = new MutationObserver(() => {
      const node = ready()
      if (node) { observer.disconnect(); resolve(node) }
    })
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-loading'] })
  })
  const slot = header.querySelector('[data-helper-landing]')?.getBoundingClientRect()
  const landing = slot ? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 } : impact
  await drawFrames(630, t => {
    drawGlass()
    const reach = radius * (t * .42 + t * t * .58)
    const front = pressureFront(landing, reach, t)
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fill(front)
    ctx.restore()
    ctx.strokeStyle = '#cf659b'
    ctx.lineWidth = 3 * (1 - t)
    ctx.stroke(front)
    drawContactSmoke(ctx, landing.x, landing.y + 12, Math.min(70, width * .12), t, 3, 'pink')
  })
}
