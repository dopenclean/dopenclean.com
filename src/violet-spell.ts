import { effectPixelRatio } from './draw-frames'
import { drawContactSmoke } from './contact-smoke'

const plum = '#432064'
const violet = '#8247ef'
const lilac = '#eedbff'
const tau = Math.PI * 2
const clamp = (t: number) => Math.max(0, Math.min(1, t))
type Point = { x: number; y: number }
const nib = [
  [plum,new Path2D('M24 -4Q7 -21 -17 -13Q-4 -12 0 -6Q-17 -9 -33 2Q-14 -1 -8 5Q-21 7 -26 16Q1 12 24 -4Z')],
  [violet,new Path2D('M20 -4Q9 -15 -7 -13Q5 -9 6 -5Q-6 -7 -20 1Q-4 0 -2 5L-14 10Q5 8 20 -4Z')],
  [lilac,new Path2D('M19 -4Q9 -9 1 -8L8 -4 -4 2Q7 1 19 -4Z')],
] as const

const segments = 26
const taper = Float64Array.from({length:segments+1}, (_,i) => Math.sin(Math.PI*i/segments)**.8)
const brushX = new Float64Array(segments+1), brushY = new Float64Array(segments+1)
const backX = new Float64Array(segments+1), backY = new Float64Array(segments+1)
const glint = new Path2D('M0 -14Q2 -2 14 0Q2 2 0 14Q-2 2 -14 0Q-2 -2 0 -14Z')

// Draw one edge and retain the opposite edge for the return stroke.
function brush(ctx: CanvasRenderingContext2D, sample: (t: number) => Point, width: number, ink: string) {
  for (let i=0; i<=segments; i++) {
    const point = sample(i/segments)
    brushX[i] = point.x
    brushY[i] = point.y
  }
  ctx.beginPath()
  for (let i=0; i<=segments; i++) {
    const previous = Math.max(0,i-1), next = Math.min(segments,i+1)
    const dx = brushX[next]-brushX[previous], dy = brushY[next]-brushY[previous]
    const weight = width*taper[i]/(Math.hypot(dx,dy) || 1)
    ctx.lineTo(brushX[i]-dy*weight, brushY[i]+dx*weight)
    backX[i] = brushX[i]+dy*weight
    backY[i] = brushY[i]-dx*weight
  }
  for (let i=segments; i>=0; i--) ctx.lineTo(backX[i],backY[i])
  ctx.closePath()
  ctx.fillStyle = ink
  ctx.fill()
}

export function violetEffects(layer: HTMLElement) {
  const canvas = document.createElement('canvas')
  const w = layer.clientWidth, h = layer.clientHeight
  const density = effectPixelRatio(1.5)
  canvas.width = Math.ceil(w*density)
  canvas.height = Math.ceil(h*density)
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  layer.append(canvas)
  const ctx = canvas.getContext('2d')!
  ctx.scale(density,density)
  const size = Math.min(1, Math.max(.67,w/640))
  function clear() { ctx.clearRect(0,0,w,h) }

  function charge(tip: Point, t: number) {
    const r = (5+19*t)*size
    ctx.save()
    ctx.translate(tip.x,tip.y)
    for (let i=0;i<3;i++) {
      brush(ctx,u=>{
        const angle = t*6 + i*tau/3 + u*2.9
        const radius = r*(1.7-u*.95)
        return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius*.76}
      }, (1.5+3*t)*size, i===1 ? violet : plum)
    }
    ctx.rotate(-.35+t*1.5)
    const needle = r*(.45+.3*Math.sin(t*Math.PI))
    ctx.fillStyle=violet
    ctx.beginPath()
    ctx.moveTo(-needle*1.6,0); ctx.quadraticCurveTo(-2,-2,0,-needle)
    ctx.quadraticCurveTo(2,-2,needle*1.6,0); ctx.quadraticCurveTo(2,2,0,needle)
    ctx.quadraticCurveTo(-2,2,-needle*1.6,0); ctx.fill()
    ctx.restore()
  }
  function trajectory(from: Point, hit: Point, t: number) {
    const u=clamp(t)
    const lift=Math.min(70,Math.hypot(hit.x-from.x,hit.y-from.y)*.32)
    return {x:from.x+(hit.x-from.x)*u,y:from.y+(hit.y-from.y)*u-lift*Math.sin(Math.PI*u)}
  }
  function flight(from: Point, hit: Point, progress: number, drain = 0) {
    const head = clamp(progress)
    // The outer strands overtake each other as the long stroke catches the tip.
    for (let i=0;i<3;i++) {
      // Sample only the visible arc so the brush always begins at zero width.
      const span = Math.min(head, .86-i*.1)*(1-drain)
      brush(ctx,u=>{
        const phase = head-(1-u)*span
        const p = trajectory(from,hit,phase)
        const curl = Math.sin((u*1.4-head*.8)*Math.PI*2+i*2.1)
        return {x:p.x,y:p.y+curl*Math.sin(Math.PI*u)*clamp(span*5)*(12-i*2)*size}
      }, (8-i*2)*size*clamp(span*4), [plum,violet,lilac][i])
    }
    if (drain > 0) return
    const pos = trajectory(from,hit,head), prev = trajectory(from,hit,head-.02)
    ctx.save()
    ctx.translate(pos.x,pos.y)
    ctx.rotate(Math.atan2(pos.y-prev.y,pos.x-prev.x))
    ctx.scale(size,size)
    // A hooked nib with a split tail, ink shadow and a short lilac cutting edge.
    for (const [ink,path] of nib) {ctx.fillStyle=ink; ctx.fill(path)}
    ctx.restore()
  }
  function impact(hit: Point, t: number, heading: number, spellHit = false) {
    if (t<=0 || t>=1) return
    const reach = (1-(1-t)**3)*size
    ctx.save()
    ctx.translate(hit.x,hit.y)
    ctx.rotate(heading)
    if (spellHit && t < .54) {
      const beat = t / .54
      const radius = size * (22 + 24 * Math.sin(Math.PI * beat)) * (1 - beat ** 3)
      ctx.save()
      ctx.scale(radius, radius * .78)
      const burst = new Path2D('M1.34 0L.32 .13 .63 .66 .12 .34 -.22 1.04 -.29 .29 -1.14 .54 -.49 .07 -1.35 -.36 -.25 -.25 -.39 -.92 .04 -.34 .72 -.74 .36 -.19Z')
      ctx.fillStyle = plum
      ctx.fill(burst)
      ctx.scale(.79,.79)
      ctx.fillStyle = violet
      ctx.fill(burst)
      ctx.scale(.62,.62)
      ctx.fillStyle = lilac
      ctx.fill(burst)
      ctx.restore()
    }
    for (let i=0;i<11;i++) {
      const a=i*2.4, length=(30+27*Math.sin(i*43)**2)*reach
      const start = length*t
      brush(ctx,u=>{
        const d=start+u*(length-start)
        return {x:Math.cos(a)*d*1.45, y:Math.sin(a)*d + Math.sin(Math.PI*u)*4}
      },(1-t)*(2+i%3)*size,i%3===0?plum:violet)
    }
    ctx.restore()
    drawContactSmoke(ctx,hit.x,hit.y,46*size,t,4,'violet')
  }
  function intake(tip: Point, t: number) {
    const envelope=Math.min(1,t/.15,(1-t)/.10)
    if (envelope <= 0) return
    // Short inward-moving strokes collapse into the nib as each orbit closes.
    for (let i=0;i<8;i++) {
      const phase=(t*2.6+i*.382)%1
      brush(ctx,u=>{
        const inward=clamp(phase-(1-u)*.18)
        const radius=(1-inward)**1.65*(36+(i%4)*12)*size
        const angle=i*2.4+inward*2.9
        return {x:tip.x+Math.cos(angle)*radius,y:tip.y+Math.sin(angle)*radius*.72}
      },size*(1.1+i%3)*Math.sin(phase*Math.PI)*envelope,i%2? violet:plum)
    }
    ctx.save()
    ctx.translate(tip.x,tip.y)
    const pulse = envelope * size * (1 + .11 * Math.sin(t * tau * 3))
    ctx.scale(pulse,pulse)
    const halo = ctx.createRadialGradient(0,0,1,0,0,21)
    halo.addColorStop(0,'#b473ff')
    halo.addColorStop(.42,'#994affad')
    halo.addColorStop(1,'#8247ef00')
    ctx.fillStyle=halo
    ctx.fillRect(-21,-21,42,42)
    ctx.rotate(-.28+t*.55)
    ctx.fillStyle=violet
    ctx.fill(glint)
    ctx.scale(.68,.68)
    ctx.fillStyle='#fff3ff'
    ctx.fill(glint)
    ctx.restore()
  }
  function slipstream(x:number,y:number,direction:number,pitch:number,width:number,speed:number) {
    const strength=clamp((speed-.25)/1.1)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(pitch*Math.PI/180)
    ctx.scale(-direction*width/100,width/100)
    for (let i=0;i<3;i++) {
      brush(ctx,u=>({
        x:32+i*4+u*(12+strength*32-i*5),
        y:9+i*6+Math.sin(u*Math.PI)*3-u*u*(5+i*2),
      }),(.75-i*.12)*strength,i===1?'#a99db9':'#726783')
    }
    ctx.restore()
  }
  return {clear,charge,flight,impact,intake,slipstream}
}
