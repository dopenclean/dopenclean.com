import { readyPose } from './wand-poses'

type KdsPoint = { x: number; y: number }

// Map the 512-unit drawing through the same centered transform as the actor.
// Using the pose itself keeps the ink registered without forcing SVG layout.
export function kdsArtMatrix(x:number, y:number, size:number, roll:number, scale:number, facing:number) {
  const unit = size * scale / 512
  return new DOMMatrix().translateSelf(x,y).rotateSelf(roll)
    .scaleSelf(facing*unit,unit).translateSelf(-256,-256)
}

// Traced in the idle drawing's 512-unit space. The crown stays round while
// progressively lower cloth points travel further and catch up later.
const silhouette = 'M179 122 C145 148 148 101 181 79 C215 48 275 52 316 77 C374 112 410 185 396 234 Q391 257 374 276 Q351 300 373 345 C387 376 417 410 395 429 Q385 440 363 430 Q346 423 334 439 Q315 459 293 447 Q269 428 250 442 Q224 461 206 441 Q193 419 174 426 Q144 434 141 415 Q139 402 155 387 Q188 353 192 324 Q195 302 177 274 Q132 197 179 122 Z'
const pleats = [
  'M182 409 Q202 395 215 369 Q209 400 188 408 Z',
  'M249 422 Q265 402 277 370 Q276 407 249 422 Z',
  'M337 360 Q351 393 336 417 Q340 389 337 360 Z',
]

function clothPath(d: string) {
  const coordinates = Array.from(d.matchAll(/([MCQ])\s*((?:[\d.]+\s+[\d.]+\s*)+)/g), match => ({
    command: match[1], values: match[2].trim().split(/\s+/).map(Number),
  }))
  return (drag: number, lift: number, ripple: number) => {
    return coordinates.map(({command, values}) => {
      const points: string[] = []
      for (let i = 0; i < values.length; i += 2) {
        const x = values[i], y = values[i + 1]
        const depth = Math.max(0, (y - 246) / 204)
        const weight = depth * depth * (2 - depth)
        const edge = (x - 266) / 133
        points.push((x + drag * weight).toFixed(2), (y - weight * (lift + ripple * edge)).toFixed(2))
      }
      return command + points.join(' ')
    }).join('') + 'Z'
  }
}

const bodyDrawing = clothPath(silhouette)
const drawnPleats = pleats.map(clothPath)

// Both sleeves are drawn around their own elbow. Opening the mitten pulls
// the thumb away from the palm so the incoming and releasing hands read apart.
function sleeveOutline(hand:KdsPoint, elbow:KdsPoint, shoulder:KdsPoint, open:number) {
  const length=Math.max(1,Math.hypot(hand.x-elbow.x,hand.y-elbow.y))
  const ux=(hand.x-elbow.x)/length, uy=(hand.y-elbow.y)/length
  const wrist=(along:number,across:number)=>
    `${hand.x+ux*along-uy*across} ${hand.y+uy*along+ux*across}`
  const edge=(p:KdsPoint,width:number)=>`${p.x-uy*width} ${p.y+ux*width}`
  return `M${edge(shoulder,19)} Q${edge(elbow,17)} ${wrist(-21,14)}
    C${wrist(-12,29+5*open)} ${wrist(19+8*open,29)} ${wrist(25+7*open,8)}
    Q${wrist(29,1)} ${wrist(24-12*open,-7)}
    Q${wrist(24+10*open,-13-8*open)} ${wrist(12,-23-4*open)}
    Q${wrist(-10,-31)} ${wrist(-23,-13)} Q${edge(elbow,-15)} ${edge(shoulder,-19)}`
}
// From the hem, go up the raised elbow, around the fist and back into the crown.
const overheadDrawing = clothPath('M166 96 Q171 86 181 79 ' +
  silhouette.slice(silhouette.indexOf('C215 48'),silhouette.indexOf('Q188 353')) +
  'Q183 354 185 335 C186 319 177 310 166 302 C135 276 120 226 126 176 Q128 154 132 137 C118 127 122 106 133 96 Q150 83 166 96 Z')

// Corresponding points around the crown and hem keep their volume through the front cel.
function makeTurnContour() {
  // Flatten the ink curves once. Repeated SVG getPointAtLength calls walk the
  // whole path and used to block the first frame of the turn on phones.
  const trace: { x: number; y: number; distance: number }[] = []
  for (const match of silhouette.matchAll(/([MCQ])([\d\s.-]+)/g)) {
    const values = match[2].trim().split(/\s+/).map(Number)
    if (match[1] === 'M') {
      trace.push({x:values[0], y:values[1], distance:0})
      continue
    }
    const start = trace[trace.length-1]
    for (let step=1; step<=20; step++) {
      const t=step/20, u=1-t
      const coord = (axis:number) => {
        const from=axis===0 ? start.x : start.y
        if (match[1]==='Q') return u*u*from + 2*u*t*values[axis] + t*t*values[axis+2]
        return u*u*u*from + 3*u*u*t*values[axis] + 3*u*t*t*values[axis+2] + t*t*t*values[axis+4]
      }
      const x=coord(0), y=coord(1), last=trace[trace.length-1]
      trace.push({x,y,distance:last.distance+Math.hypot(x-last.x,y-last.y)})
    }
  }
  const count=160, length=trace[trace.length-1].distance
  let cursor=1
  const points=Array.from({length:count},(_,i)=>{
    const distance=i*length/count
    while (trace[cursor].distance<distance) cursor++
    const a=trace[cursor-1], b=trace[cursor]
    const t=(distance-a.distance)/(b.distance-a.distance)
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
  })
  const crown = points.reduce((best,p,i) => p.y < points[best].y ? i : best,0)
  return (front:number) => points.map((p,i) => {
    const other = points[(2*crown-i+2*count)%count]
    const blend = front*.5
    const x = p.x+(512-other.x-p.x)*blend
    const y = p.y+(other.y-p.y)*blend+3*front*Math.sin((p.y-60)*Math.PI/390)
    return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
  }).join('')+'Z'
}

const turnContour = makeTurnContour()

export function drawKdsBody(art: SVGSVGElement) {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  art.querySelector(':scope > [data-drawn-body]')?.remove()
  group.setAttribute('data-drawn-body','')
  group.innerHTML = '<path fill="#fdfdfd" stroke="#101117" stroke-width="9" stroke-linejoin="round"/><path fill="#101117"/><path fill="#fdfdfd" stroke="#101117" stroke-width="9" stroke-linecap="round"/><g fill="#151419"><path d="M225 218l8 8m5-12 9 8m108-23 7 7m5-12 7 7" fill="none" stroke="#151419" stroke-width="5" stroke-linecap="round"/></g>'
  art.prepend(group)
  const [outline, folds, freeHand] = group.querySelectorAll<SVGPathElement>(':scope > path')
  const cheeks = group.querySelector('g')!
  const eyes = art.querySelector<SVGGElement>('.kds-eyes')!
  const mouth = art.querySelector<SVGPathElement>('.kds-charge-art > path')!
  const arm = art.querySelector<SVGPathElement>('path[data-throw-arm]')!
  const grip = art.querySelector<SVGGElement>(':scope > g[transform]')!
  const wand = grip.querySelector<SVGGElement>('g')!
  art.parentElement!.setAttribute('data-action-body', '')
  let turning = false
  const cloth: [number,number,number] = [0,0,0]
  let sleeveCel: SVGGElement | undefined
  return {
    wand,
    turn(front:number) {
      turning = true
      outline.setAttribute('d',turnContour(front))
      // The eyes lead the shoulders. The far mitten travels across the belly a beat later.
      const eyesFront = Math.sin(front*Math.PI/2)
      eyes.setAttribute('transform',`translate(${-39.5*eyesFront} 0) rotate(${9.8*eyesFront} 295 178)`)
      mouth.setAttribute('transform',`translate(${-42*eyesFront} 0) rotate(${13*eyesFront} 298 222)`)
      cheeks.setAttribute('opacity',String(1-front))
      freeHand.setAttribute('transform',`translate(${-118*front} ${-27*front})`)
      folds.setAttribute('opacity',String(1-.82*front))
    },
    pose(drag: number, lift: number, ripple: number, look: number, brace: number) {
      cloth[0]=drag; cloth[1]=lift; cloth[2]=ripple
      if (turning) {
        turning = false
        cheeks.removeAttribute('opacity')
        folds.removeAttribute('opacity')
        freeHand.removeAttribute('transform')
      }
      outline.setAttribute('d', bodyDrawing(drag, lift, ripple))
      folds.setAttribute('d', drawnPleats.map(path => path(drag, lift, ripple)).join(''))
      // The far mitten tucks into the ribs on the drive and opens again on braking.
      const x = 375 - 19 * brace, y = 295 + 9 * brace
      freeHand.setAttribute('d', `M${x-17} ${y-24} C${x+10} ${y-43} ${x+34} ${y-17} ${x+31} ${y+8} C${x+27} ${y+36} ${x-12} ${y+38} ${x-25} ${y+13} Q${x-37} ${y-9} ${x-17} ${y-24}Z`)
      // Move the same charged features over the rounded head during the bank.
      const face = `translate(${264 - 55 * look} ${198 - 4 * look}) rotate(${13 * look}) scale(${1 - .06 * look} 1) translate(-264 -198)`
      for (const part of [eyes, mouth, cheeks]) part.setAttribute('transform', face)
    },
    // Draw in screen-facing coordinates so the wrist, elbow and shaft stay
    // on their own arcs while the torso moves between its two profile drawings.
    passWand(handle:KdsPoint, angle:number, mirrored:boolean,
      left:KdsPoint, leftElbow:KdsPoint, leftOpen:number,
      right:KdsPoint, rightElbow:KdsPoint, rightOpen:number) {
      const facing=mirrored?'translate(512 0) scale(-1 1) ':''
      grip.setAttribute('transform',`${facing}translate(${handle.x} ${handle.y})`)
      wand.setAttribute('transform',`rotate(${angle})`)
      if (freeHand.parentElement!==arm.parentElement) art.insertBefore(freeHand,arm)
      arm.setAttribute('transform',facing.trim() || 'none')
      freeHand.setAttribute('transform',facing.trim() || 'none')
      arm.setAttribute('d',sleeveOutline(left,leftElbow,{x:188,y:292},leftOpen))
      freeHand.setAttribute('d',sleeveOutline(right,rightElbow,{x:324,y:289},rightOpen))
    },
    hold(hand: KdsPoint, bend: number, overhead = 0, front = 0) {
      if (freeHand.parentNode!==group) {
        freeHand.removeAttribute('transform')
        group.insertBefore(freeHand,cheeks)
      }
      arm.removeAttribute('transform')
      grip.setAttribute('transform', `translate(${hand.x} ${hand.y})`)
      // The elbow folds outward as the hand approaches the shoulder, then
      // straightens on release. The round mitten closes over the banded grip.
      const shoulder = {x: 188 + 68*front, y: 292}
      const dx = hand.x - shoulder.x, dy = hand.y - shoulder.y
      const length = Math.max(1, Math.hypot(dx, dy))
      const fold = Math.sqrt(Math.max(0, 1 - Math.min(1, length / 174) ** 2))
      const elbow = {
        x: shoulder.x + dx * .48 - fold * (33 + bend) * (1-front),
        y: shoulder.y + dy * .48 + fold * (29 + bend) * (1-front),
      }
      const forearmLength = Math.max(1, Math.hypot(hand.x - elbow.x, hand.y - elbow.y))
      const ux = (hand.x - elbow.x) / forearmLength, uy = (hand.y - elbow.y) / forearmLength
      const knuckle = (along: number, across: number) => ({
        x: hand.x + along * ux - across * uy, y: hand.y + along * uy + across * ux,
      })
      const side = (p: KdsPoint, width: number) => ({
        x: p.x - dy / length * width, y: p.y + dx / length * width,
      })
      const u = Math.min(1, Math.hypot(hand.x - readyPose.x, hand.y - readyPose.y) / 44)
      const blend = Math.max(front,u * u * (3 - 2 * u))
      const point = (x: number, y: number, target: KdsPoint) =>
        `${x + (target.x - x) * blend} ${y + (target.y - y) * blend}`
      // In the high hold the outside of the sleeve flows down into the waist.
      // The inner ink line tapers out under the cheek instead of cutting across the chest.
      const sleeve = (normal:KdsPoint,x:number,y:number) => ({
        x:normal.x+(x-normal.x)*overhead, y:normal.y+(y-normal.y)*overhead,
      })
      arm.setAttribute('d', [
        `M${point(173,264,sleeve(side(shoulder,23),179,258))} Q${point(178,293,sleeve(side(elbow,22),155,235))} ${point(147,321,knuckle(-20,15))}`,
        `Q${point(125,323,knuckle(-10,27))} ${point(124,346,knuckle(3,26))}`,
        `C${point(125,361,knuckle(31,25))} ${point(136,372,knuckle(33,-11))} ${point(151,372,knuckle(12,-20))}`,
        `Q${point(161,372,knuckle(1,-27))} ${point(167,366,knuckle(-10,-21))}`,
        `Q${point(173,360,knuckle(-21,-21))} ${point(175,353,knuckle(-24,-12))}`,
        `Q${point(194,341,sleeve(side(elbow,-17),118,262))} ${point(205,326,sleeve(side(shoulder,-21),184,306))}`,
        overhead ? `q${8*overhead} ${8*overhead} ${6*overhead} ${21*overhead}` : '',
      ].join(' '))
      const catchPose = Math.max(0,Math.min(1,(overhead-.84)/.16))
      if (catchPose>0) {
        if (!sleeveCel) {
          sleeveCel=document.createElementNS(art.namespaceURI,'g') as SVGGElement
          sleeveCel.innerHTML='<path fill="#fdfdfd" stroke="#101117" stroke-width="9" stroke-linejoin="round"/><path fill="#101117" d="M164 93Q181 105 175 124Q172 136 161 142Q153 173 151 204Q149 230 159 246Q145 232 145 205Q145 174 155 137Q169 130 169 116Q172 105 164 93Z"/>'
          outline.after(sleeveCel)
        }
        // Keep the banded handle behind the closed fist in the final drawing.
        if (grip.nextElementSibling!==group) art.insertBefore(grip,group)
        sleeveCel.firstElementChild!.setAttribute('d',overheadDrawing(...cloth))
        sleeveCel.setAttribute('opacity',String(catchPose))
        for (const part of [outline,arm]) part.setAttribute('opacity',String(1-catchPose))
      } else if (sleeveCel) {
        art.insertBefore(grip,arm)
        sleeveCel.remove()
        sleeveCel=undefined
        for (const part of [outline,arm]) part.removeAttribute('opacity')
      }
    },
  }
}

export const deskGrip = { x: 153, y: 116 }
