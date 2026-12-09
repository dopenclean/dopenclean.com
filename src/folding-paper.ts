// Three printed panels share two hinges. The position of a hinge is the
// projected end of the preceding panel, so the artwork stays joined mid-fold.
function buildFold(paper: HTMLElement, bounds: DOMRect, absorbing: boolean) {
  const stampBounds = Array.from(paper.querySelectorAll('.project-stamp'), stamp => stamp.getBoundingClientRect())
  const topOfRow = (index: number) => stampBounds[index].top - bounds.top - 6
  const cuts = absorbing
    ? Array.from({length:9},(_,i)=>bounds.height*i/8)
    : [0, topOfRow(0), topOfRow(2), bounds.height]
  const sheet = document.createElement('div')
  sheet.className = 'folded-album helperTypography'
  sheet.style.width = bounds.width+'px'
  sheet.style.height = bounds.height+'px'
  const panels = cuts.slice(0,-1).map((top,i)=>{
    const piece = document.createElement('div')
    piece.className='album-fold'
    piece.style.height = (cuts[i+1]-top+.45)+'px'
    const print = paper.cloneNode(true) as HTMLElement
    // Keep grid tracks in place, but only paint stamp artwork in strips it intersects.
    print.querySelectorAll<HTMLElement>('.project-stamp').forEach((stamp, index) => {
      const rect = stampBounds[index]
      if (rect.bottom < bounds.top + top - 4 || rect.top > bounds.top + cuts[i+1] + 4) {
        stamp.replaceChildren()
        stamp.style.height = rect.height + 'px'
      }
    })
    print.style.cssText=`position:absolute;left:0;top:${-top}px;width:${bounds.width}px;height:${bounds.height}px;margin:0;pointer-events:none`
    // Each duplicated print owns its hatch definitions.
    print.querySelectorAll('[id]').forEach(def=>{
      const id=def.id
      def.id=id+'-fold-'+i
      print.querySelectorAll('[fill]').forEach(node=>{
        if (node.getAttribute('fill')===`url(#${id})`) node.setAttribute('fill',`url(#${def.id})`)
      })
    })
    const shade = document.createElement('i')
    piece.append(print,shade)
    sheet.append(piece)
    return {piece,shade,top,height:cuts[i+1]-top}
  })
  const stage = document.createElement('div')
  stage.className = 'album-fold-stage'
  stage.inert = true
  stage.setAttribute('aria-hidden','true')
  stage.append(sheet)
  return {
    width: bounds.width, height: bounds.height, viewportWidth: innerWidth, absorbing,
    prime() {
      // Keep the three hinges (or eight curl strips) on screen at print size
      // so Chrome can rasterize them before the first moving exposure.
      sheet.style.transform = `translate(${bounds.left}px,${bounds.top}px)`
      panels.forEach(({piece,top}) => { piece.style.transform = `translateY(${top}px)` })
      document.body.append(stage)
    },
    mount(currentBounds: DOMRect) {
      bounds = currentBounds
      if (!stage.isConnected) document.body.append(stage)
      sheet.style.transform = ''
      stage.dataset.playing = ''
      paper.style.visibility='hidden'
    },
    discard() { stage.remove() },
    draw(flat: number, x: number, y: number, scale: number, tilt: number) {
      sheet.style.transform=`translate(${x}px,${y}px) rotate(${tilt}deg) scale(${scale})`
      let hingeX=0, hingeY=0
      panels.forEach(({piece,shade,height},i)=>{
        const t=Math.min(1,Math.max(0,(flat-i*.10)/(1-i*.10)))
        const angle=(1-t)*[.15,-1.47,1.48][i]
        const shear=Math.sin(angle)*.24
        const vertical=Math.cos(angle)
        piece.style.transform=`matrix(1,0,${shear},${vertical},${hingeX},${hingeY})`
        shade.style.opacity=String(Math.abs(Math.sin(angle))*(i===1?.26:.11))
        hingeX+=height*shear
        hingeY+=height*vertical
      })
    },
    absorb(tip: DOMPoint, progress: number) {
      sheet.style.visibility=progress>=1?'hidden':'visible'
      if (progress>=1) return
      // The mouth draws the top edge in first. Adjacent strips share both edge
      // vertices, so their text and artwork follow one continuous paper curl.
      const edges=cuts.map(top=>{
        const depth=top/bounds.height
        const t=Math.max(0,Math.min(1,(progress-.42*depth)/.58))
        const u=t*t*(3-2*t)
        const remaining=Math.max(.0015,(1-u)**1.45)
        const belly=Math.sin(u*Math.PI)
        const curl=depth*depth*Math.sin(2*Math.PI*u)*belly
        const center=(bounds.left+bounds.width/2)*(1-u)+tip.x*u+belly*bounds.width*.14-curl*bounds.width*.08
        return {
          x:center-bounds.width*remaining/2,
          y:(bounds.top+top)*(1-u)+tip.y*u-belly*12-curl*bounds.height*.07,
          width:bounds.width*remaining,
          shade:belly*.20,
        }
      })
      panels.forEach(({piece,shade,height},i)=>{
        const upper=edges[i], lower=edges[i+1]
        const ratio=upper.width/lower.width
        // Project a rectangle onto the trapezoid between the shared edges.
        const dx=(lower.x*ratio-upper.x)/height
        const dy=(lower.y*ratio-upper.y)/height
        piece.style.transform=`matrix3d(${upper.width/bounds.width},0,0,0,${dx},${dy},0,${(ratio-1)/height},0,0,1,0,${upper.x},${upper.y},0,1)`
        shade.style.opacity=String(upper.shade)
      })
    },
    remove() {stage.remove(); paper.style.visibility=''},
  }
}

const prepared = new WeakMap<HTMLElement, ReturnType<typeof buildFold>>()

export function prepareFold(paper: HTMLElement, absorbing: boolean) {
  const fold = buildFold(paper, paper.getBoundingClientRect(), absorbing)
  prepared.get(paper)?.discard()
  prepared.set(paper, fold)
  fold.prime()
  // A synchronous route handoff can consume the staged print in this turn.
  return () => queueMicrotask(() => {
    if (prepared.get(paper) !== fold) return
    prepared.delete(paper)
    fold.discard()
  })
}

export function foldedAlbum(paper: HTMLElement, absorbing = false) {
  const bounds = paper.getBoundingClientRect()
  const cached = prepared.get(paper)
  const fold = cached && cached.absorbing === absorbing && cached.width === bounds.width &&
    cached.height === bounds.height && cached.viewportWidth === innerWidth
    ? cached : buildFold(paper, bounds, absorbing)
  prepared.delete(paper)
  if (cached && cached !== fold) cached.discard()
  fold.mount(bounds)
  return fold
}
