// The holes and the flakes share a clock and an origin on the printed sheet.
function dustPattern(sheet: HTMLElement, rect: DOMRect, hit: { x: number; y: number }) {
  const stamps = Array.from(sheet.querySelectorAll<HTMLElement>('.stamp-cut'), stamp => ({
    rect: stamp.getBoundingClientRect(),
    paper: getComputedStyle(stamp).getPropertyValue('--stock'),
    ink: getComputedStyle(stamp).getPropertyValue('--ink'),
  }))
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.innerHTML = '<defs><mask id="kds-paper-erosion" maskUnits="userSpaceOnUse" x="-6" y="-6"><rect x="-6" y="-6" fill="white"/><path fill="black"/></mask></defs>'
  const mask = svg.querySelector('mask')!
  const holes = mask.querySelector('path')!
  for (const element of [mask, mask.querySelector('rect')!]) {
    element.setAttribute('width', String(rect.width + 12))
    element.setAttribute('height', String(rect.height + 12))
  }
  let seed = 7451
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const subdivisions = matchMedia('(pointer: coarse) and (max-width: 600px)').matches ? 17 : 24
  const step = Math.max(13, Math.max(rect.width, rect.height) / subdivisions)
  type Flake = {
    x: number; y: number; wind: number; lift: number; curl: number
    spin: number; size: number; lag: number; life: number; color: string
    kickX: number; kickY: number
  }
  const cells: { x: number; y: number; time: number; finalHole: string; flakes: Flake[] }[] = []
  for (let row = 0; row <= Math.ceil(rect.height / step); row++) {
    for (let col = 0; col <= Math.ceil(rect.width / step); col++) {
      const x = (col + (random() - .5) * .64) * step
      const y = (row + (random() - .5) * .64) * step
      const dx = (rect.left + x - hit.x) / rect.width
      const dy = (rect.top + y - hit.y) / rect.height
      const time = Math.hypot(dx, dy) * 1.13 + .07 * Math.sin(row * .57 + col * .26) + random() * .11
      const stamp = stamps.find(s => rect.left+x >= s.rect.left && rect.left+x <= s.rect.right && rect.top+y >= s.rect.top && rect.top+y <= s.rect.bottom)
      // Nearby scraps catch the same gust. The first impulse comes from the stamp.
      const bearing = Math.atan2(dy*rect.height, dx*rect.width)
      const gust = .5 + .5*Math.sin(row*.51+col*.19)
      const flakes = Array.from({length: random() < .45 ? 2 : 1}, () => ({
        x: rect.left + Math.max(0, Math.min(rect.width, x + (random()-.5)*step)),
        y: rect.top + Math.max(0, Math.min(rect.height, y + (random()-.5)*step)),
        kickX: Math.cos(bearing)*step*.72, kickY: Math.sin(bearing)*step*.72,
        wind: (44 + gust*66 + random()*30) * Math.min(1,rect.width/420), lift: 14 + gust*35,
        curl: 3 + gust*7, spin: random()*6.28, size: 1.5 + random()*3.5,
        lag: .03 + random()*.07, life: .40 + random()*.23,
        color: random() < .27 ? (stamp?.ink || '#837b70') : (stamp?.paper || '#fff8e9'),
      }))
      cells.push({x,y,finalHole:'',time:Math.max(0,time),flakes})
    }
  }
  let cleared = false
  function draw(sheet: HTMLElement, ctx: CanvasRenderingContext2D, age: number) {
    if (age <= 0 || (cleared && age > 2.8)) return
    let path = '', allOpen = true
    for (const cell of cells) {
      const local = age - cell.time
      if (!cleared) {
        const u = Math.min(1, Math.max(0, local / .34))
        if (u < 1) allOpen = false
        if (cell.finalHole) path += cell.finalHole
        else if (u > 0) {
          // Overlapping, uneven six-sided bites perforate the border and ink together.
          const r = step * 1.75 * u
          const {x,y} = cell
          const hole = `M${(x-r).toFixed(1)} ${y.toFixed(1)}l${(.46*r).toFixed(1)} ${(-.8*r).toFixed(1)} ${r.toFixed(1)} ${(-.12*r).toFixed(1)} ${(.65*r).toFixed(1)} ${(.64*r).toFixed(1)} ${(-.39*r).toFixed(1)} ${(.94*r).toFixed(1)} ${(-1.03*r).toFixed(1)} ${(.18*r).toFixed(1)}Z`
          path += hole
          if (u === 1) cell.finalHole = hole
        }
      }
      for (const f of cell.flakes) {
        const u = (local - f.lag) / f.life
        if (u <= 0 || u >= 1) continue
        const impulse = 1-(1-u)**4
        const x = f.x + f.kickX*impulse + f.wind*u*u
        const y = f.y + f.kickY*impulse - f.lift*u + Math.sin(Math.PI*2*u)*f.curl*u
        const r = f.size * Math.min(1,u*14) * (1-u*u)
        const angle = f.spin + u*4
        const ax = Math.cos(angle)*r, ay = Math.sin(angle)*r
        ctx.fillStyle=f.color
        ctx.beginPath();ctx.moveTo(x-ax,y-ay);ctx.lineTo(x-ay*.55,y+ax*.55)
        ctx.lineTo(x+ax*1.5,y+ay*1.5);ctx.lineTo(x+ay*.35,y-ax*.35);ctx.closePath();ctx.fill()
      }
    }
    if (!cleared) {
      sheet.style.maskImage = 'url("#kds-paper-erosion")'
      holes.setAttribute('d',path)
      if (allOpen) { sheet.style.visibility='hidden'; cleared=true }
    }
  }
  return (print: HTMLElement) => {
    print.before(svg)
    return (ctx: CanvasRenderingContext2D, age: number) => draw(print, ctx, age)
  }
}

const patterns = new WeakMap<HTMLElement, {rect:DOMRect; hitX:number; hitY:number; attach:ReturnType<typeof dustPattern>}>()

export function prepareAlbumDust(paper: HTMLElement) {
  const logo = paper.querySelector('.stamp-kds-online-shop .stamp-logo')!.getBoundingClientRect()
  const rect = paper.getBoundingClientRect()
  const hit = {x:logo.left+logo.width/2, y:logo.top+logo.height/2}
  patterns.set(paper,{rect,hitX:hit.x,hitY:hit.y,attach:dustPattern(paper,rect,hit)})
}

export function takeAlbumDust(paper: HTMLElement, rect: DOMRect, hit: {x:number;y:number}) {
  const cached = patterns.get(paper)
  patterns.delete(paper)
  if (cached && rect.width===cached.rect.width && rect.height===cached.rect.height &&
    rect.x===cached.rect.x && rect.y===cached.rect.y && hit.x===cached.hitX && hit.y===cached.hitY) return cached.attach
  return dustPattern(paper,rect,hit)
}
