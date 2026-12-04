// The hit fractures the daylight into two sheets. Their torn edges stay registered
// until the charge has reached the ends of the cut.
export function bayReveal(daylight: HTMLElement, hit: { x: number; y: number }) {
  const w = innerWidth, h = innerHeight
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', '100%')
  svg.setAttribute('height', '100%')
  const slope = Math.min(.91, w/h*.84)
  const tooth = Math.min(56, w*.082)
  function seam(y: number, offset = 0) {
    return [hit.x + (hit.y-y)*slope + offset*tooth, y]
  }
  const top = [seam(-4),seam(hit.y*.32,.15),seam(hit.y*.49,-.55),
    seam(hit.y*.46,.36),seam(hit.y*.78,-.16),[hit.x,hit.y]]
  const below = h-hit.y
  const bottom = [[hit.x,hit.y],seam(hit.y+.22*below,-.22),seam(hit.y+.38*below,-.67),
    seam(hit.y+.34*below,.42),seam(hit.y+.69*below,.12),seam(h+4,-.1)]
  const line = (points: number[][]) => 'M'+points.map(p=>p.join(' ')).join('L')
  const outline = line([...top,...bottom.slice(1)])
  const reach = w+h*slope+tooth*2
  const sheets = [-1,1].map(side => {
    const group = document.createElementNS(ns,'g')
    const face = document.createElementNS(ns,'path')
    const outer = side<0 ? -reach : w+reach
    face.setAttribute('d',outline+'L'+outer+' '+(h+4)+'V-4Z')
    face.setAttribute('fill','var(--page-background)')
    face.setAttribute('stroke','var(--page-background)')
    face.setAttribute('stroke-width','1')
    group.append(face)
    // A few dry-brush slivers cling to each moving lip of the tear.
    const slivers=document.createElementNS(ns,'path')
    const marks=[.09,.25,.54,.81,.93].map((fraction,index)=>{
      const y=h*fraction, [x]=seam(y,side*(1.12+index%2*.45))
      const run=(.042+index%3*.027)*w
      return 'M'+x+' '+y+'l'+side*run+' '+(-side*run*.17)+' '+(-side*run*.68)+' '+(side*run*.17+2)+'Z'
    })
    slivers.setAttribute('d',marks.join(''))
    slivers.setAttribute('fill','#a6bfcf')
    group.append(slivers)
    for (const [width,color] of [[8,'#306a91'],[3,'#74d9ff'],[1,'#e0fcff']] as const) {
      const edge = document.createElementNS(ns,'path')
      edge.setAttribute('d',outline)
      edge.setAttribute('fill','none')
      edge.setAttribute('stroke',color)
      edge.setAttribute('stroke-width',String(width))
      edge.setAttribute('stroke-linejoin','bevel')
      group.append(edge)
    }
    svg.append(group)
    return group
  })
  const leaders = [[...top].reverse(),bottom].map(points => {
    const path = document.createElementNS(ns,'path')
    path.setAttribute('d',line(points))
    path.setAttribute('pathLength','1')
    path.setAttribute('fill','none')
    path.setAttribute('stroke','#318fc1')
    path.setAttribute('stroke-width','2.4')
    path.setAttribute('stroke-dasharray','1')
    svg.append(path)
    return path
  })
  daylight.append(svg)
  svg.style.visibility='hidden'
  return (age: number) => {
    if (age<=0 || daylight.hidden) return
    if (age>=1.18) {daylight.hidden=true; return}
    svg.style.visibility='visible'
    daylight.style.background='transparent'
    const charge=Math.min(1,age/.22)
    leaders.forEach(p=>p.setAttribute('stroke-dashoffset',String(1-charge)))
    sheets.forEach((group,i)=>{
      const side=i ? 1 : -1
      const u=Math.max(0,Math.min(1,(age-.20-i*.055)/.91))
      // A short recoil opens a sliver, then the sheets shear past the frame.
      const travel=reach*(u*u*(2.3-1.3*u))
      group.setAttribute('transform','translate('+side*travel+' 0)')
      for (const edge of Array.from(group.children).slice(1)) {
        edge.setAttribute('opacity',String(Math.min(1,u*14)*(1-u)))
      }
    })
    for(const p of leaders) p.setAttribute('opacity',String(Math.max(0,1-(age-.20)/.12)))
  }
}
