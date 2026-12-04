import { effectPixelRatio } from './draw-frames'
import { drawFrames } from './draw-frames'
import { drawContactSmoke } from './contact-smoke'

export async function smokeIntoAbout(layer: HTMLElement, orb: HTMLElement, tip: DOMPoint, ghost: HTMLElement, label: HTMLElement, enter: () => void) {
  const canvas = document.createElement('canvas')
  const width = layer.clientWidth
  const height = layer.clientHeight
  const density = effectPixelRatio(1.5)
  canvas.width = Math.ceil(width * density)
  canvas.height = Math.ceil(height * density)
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  layer.append(canvas)
  const ctx = canvas.getContext('2d')!
  ctx.scale(density, density)
  const box = label.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const arc = Math.min(48, Math.hypot(x - tip.x, y - tip.y) * 0.16)
  const point = (t: number) => [tip.x + (x - tip.x) * t, tip.y + (y - tip.y) * t - Math.sin(Math.PI * t) * arc]
  const clear = () => ctx.clearRect(0, 0, width, height)
  function flame(px: number, py: number, size: number, sway: number) {
    ctx.save()
    ctx.translate(px, py)
    ctx.scale(size, size)
    ctx.fillStyle = '#176640'
    ctx.beginPath()
    ctx.moveTo(-1, 0)
    ctx.bezierCurveTo(-1.6, -1, -.4, -1.4, -.8, -2.1)
    ctx.quadraticCurveTo(-.35, -2, -.3, -1.5)
    ctx.bezierCurveTo(-.1, -2.3, sway, -2.3, sway, -3.4)
    ctx.bezierCurveTo(1.6, -2.3, .35, -1.7, 1, -1.2)
    ctx.bezierCurveTo(1.6, -.4, .8, .5, 0, .4)
    ctx.fill()
    ctx.fillStyle = '#aeff8c'
    ctx.beginPath()
    ctx.moveTo(-.55, 0)
    ctx.quadraticCurveTo(-.8, -.5, .25, -1.7)
    ctx.quadraticCurveTo(.1, -.9, .62, -.6)
    ctx.quadraticCurveTo(.7, .35, -.55, 0)
    ctx.fill()
    ctx.restore()
  }

  const prepared = new Promise<HTMLElement>(resolve => {
    window.addEventListener('about-ready', () => resolve(document.querySelector<HTMLElement>('[data-preparing-about] .manga-spread')!), { once: true })
    window.dispatchEvent(new Event('prepare-about'))
  })
  orb.hidden = true
  await drawFrames(235, t => {
    clear()
    for (let ray = 0; ray < 3; ray++) {
      ctx.beginPath()
      for (let i = 0; i <= 20; i++) {
        const u = Math.max(0, t - (1 - i / 20) * (.5 - ray * .09))
        const [px, py] = point(u)
        const offset = Math.sin(Math.PI * i / 20) * (ray - 1) * 8
        if (!i) ctx.moveTo(px, py + offset)
        else ctx.lineTo(px, py + offset)
      }
      ctx.strokeStyle = ['#378f51', '#82e581', '#c1ffa5'][ray]
      ctx.lineWidth = 2 + ray
      ctx.stroke()
    }
    const [px, py] = point(t)
    flame(px, py, 8, Math.sin(t * 12) * .6)
  })
  const spread = await prepared
  const heading = spread.querySelector('h1')!
  const illustration = spread.querySelector<HTMLElement>('.manga-illustration')!
  const copy = spread.querySelector<HTMLElement>('.manga-copy')!
  const portrait = spread.querySelector<HTMLElement>('.manga-ghost')!
  // Measure the actual glyph run rather than the full-width heading box.
  function textBounds(element: HTMLElement) {
    const range = document.createRange()
    range.selectNodeContents(element)
    return range.getBoundingClientRect()
  }
  const from = textBounds(label)
  const to = textBounds(heading)
  const oldGhost = ghost.getBoundingClientRect()
  const newGhost = portrait.getBoundingClientRect()
  const panel = illustration.getBoundingClientRect()
  const paper = copy.getBoundingClientRect()
  const title = document.createElement('span')
  const font = getComputedStyle(heading)
  title.textContent = label.textContent
  title.style.cssText = `position:absolute;white-space:nowrap;font:${font.fontWeight} ${font.fontSize}/1 ${font.fontFamily};color:#171822`
  // Align its text pixels with the real heading, including the font's ascenders.
  layer.append(title)
  const ink = textBounds(title)
  const titleBox = title.getBoundingClientRect()
  title.style.left = `${to.left - (ink.left-titleBox.left)}px`
  title.style.top = `${to.top - (ink.top-titleBox.top)}px`
  title.style.transformOrigin = `${ink.left-titleBox.left}px ${ink.top-titleBox.top}px`
  const titleScale = from.width / to.width
  const dx = from.left-to.left
  const dy = from.top-to.top
  const atTitle = (t: number, sx: number, sy: number, lift = 0) =>
    `translate(${dx*(1-t)}px,${dy*(1-t)-lift}px) scale(${sx},${sy})`
  title.style.transform = atTitle(0,titleScale,titleScale)
  label.style.visibility = 'hidden'
  const neighbors = Array.from(label.parentElement!.querySelectorAll('a')).filter(link => link !== label)
  neighbors.forEach((link,i) => link.animate([
    { transform:'translateY(0)',opacity:1 },
    { transform:`translateY(${8+i*3}px)`,opacity:0 },
  ],{duration:170,delay:i*18,fill:'forwards'}))
  title.animate([
    { transform:atTitle(0,titleScale,titleScale) },
    { transform:atTitle(0,titleScale*1.09,titleScale*.78),offset:.33 },
    { transform:atTitle(0,titleScale,titleScale) },
  ],{duration:210})
  await drawFrames(210,t=>{
    clear()
    drawContactSmoke(ctx,x,y,Math.max(22,from.width*.45),t*.48,0,'green')
  })

  const actor = portrait.cloneNode(true) as HTMLElement
  actor.style.cssText = `position:absolute;left:${newGhost.left}px;top:${newGhost.top}px;width:${newGhost.width}px;transform-origin:0 0;animation:none`
  // Both poses use the same canvas registration, including the wand pivot.
  const actorWand = actor.querySelector<SVGGElement>('svg > g[transform] > g[transform]')!
  const aimed = ghost.querySelector<SVGGElement>('svg > g[transform] > g[transform]')!.getAttribute('transform')!
  const rest = actorWand.getAttribute('transform')!
  actorWand.animate([{transform:aimed.replace(')','deg)')},{transform:rest.replace(')','deg)')}],
    {duration:490,easing:'ease-in-out'})
  layer.append(actor)
  const h = oldGhost.width/newGhost.width
  const gx = oldGhost.left-newGhost.left
  const gy = oldGhost.top-newGhost.top
  const timing = {duration:780,fill:'both' as const,easing:'cubic-bezier(.28,.04,.22,1)'}
  actor.animate([
    {transform:`translate(${gx}px,${gy}px) scale(${h})`},
    {transform:`translate(${gx*.63}px,${gy*.65-30}px) scale(${h+.05}) rotate(-6deg)`,offset:.42},
    {transform:'translate(0,3px) scale(1.024,.977)',offset:.85},
    {transform:'none'},
  ],timing)
  title.animate([
    {transform:atTitle(0,titleScale,titleScale)},
    {transform:atTitle(.52,(1+titleScale)/2,(1+titleScale)/2,17),offset:.44},
    {transform:atTitle(1,1.015,.985),offset:.86},
    {transform:'none'},
  ],timing)
  heading.style.visibility = portrait.style.visibility = 'hidden'
  const horizontal = paper.left >= panel.right
  const closed = horizontal ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)'
  illustration.animate([{clipPath:'inset(48% 44%)'},{clipPath:'inset(0)'}],
    {duration:420,easing:'cubic-bezier(.18,.64,.24,1)',fill:'backwards'})
  copy.animate([{clipPath:closed},{clipPath:'inset(0)'}],
    {delay:145,duration:570,easing:'cubic-bezier(.32,.05,.15,1)',fill:'backwards'})
  enter()
  await drawFrames(820,t=>{
    clear()
    drawContactSmoke(ctx,x,y,Math.max(22,from.width*.45),.48+t*1.8,0,'green')
    const seam = Math.max(0,(t-.17)/.83)
    drawContactSmoke(ctx,paper.left+4,horizontal ? paper.top+paper.height*.55 : paper.top,34,seam,1,'green')
    drawContactSmoke(ctx,newGhost.left+newGhost.width*.5,newGhost.top+newGhost.height*.8,22,(t-.68)*3.2,2,'green')
  })
  heading.style.visibility = portrait.style.visibility = ''
}
