const lobe = new Path2D('M-18 4C-24-2-18-11-11-11C-9-19 2-20 7-14C16-18 23-9 20-2C26 6 17 14 10 12C5 19-6 17-9 11Q-18 12-18 4Z')
const light = new Path2D('M-17 2Q-19-6-10-7C-8-16 0-16 6-11Q18-14 17-5Q21 1 15 5Q9 8 6 4Q2 12-6 7Q-9 4-12 6Q-16 6-17 2Z')

const smokeInk = {
  green: ['#48b67a', '#6b9c7f', '#c6eacb', '#44795c'],
  pink: ['#db569f', '#ce80af', '#ffc9e7', '#a84d84'],
  violet: ['#8150be', '#9175bd', '#eadbff', '#57357f'],
}

// Local time starts at contact. The pressure ring outruns the heavier puffs;
// each curl rises and pinches shut on its own exposure.
export function drawContactSmoke(ctx: CanvasRenderingContext2D, x: number, y: number,
  size: number, t: number, seed: number, color: 'green' | 'pink' | 'violet') {
  if (t <= 0 || t >= 1) return
  const [ring, shadow, lightInk, outline] = smokeInk[color]
  ctx.save()
  ctx.translate(x,y)
  if (t < .42) {
    const hit = t / .42
    ctx.strokeStyle = ring
    ctx.lineWidth = (1-hit)*3+.3
    ctx.beginPath()
    ctx.ellipse(0,0,size*(.15+hit),size*(.08+hit*.52),-.18,.3,5.8)
    ctx.stroke()
  }
  for (let i=0;i<7;i++) {
    const angle = i*2.4 + seed*.63
    const phase = Math.min(1,Math.max(0,(t-(i%3)*.035)/(1-(i%3)*.035)))
    if (!phase) continue
    const drift = 1-(1-phase)**2
    const radius = size*(.65+.35*Math.sin(i*4+seed))
    const scale = size/60 * (.52+.14*Math.cos(i)) * Math.sin(Math.PI*phase)**.7
    ctx.save()
    ctx.translate(Math.cos(angle)*radius*drift,Math.sin(angle)*radius*drift*.64-phase**2*size*.75)
    ctx.rotate(.24*Math.sin(angle)+phase*.42)
    ctx.scale(scale,scale)
    ctx.fillStyle = shadow
    ctx.fill(lobe)
    ctx.fillStyle = lightInk
    ctx.fill(light)
    ctx.strokeStyle = outline
    ctx.lineWidth = 1.5
    ctx.stroke(lobe)
    ctx.restore()
  }
  ctx.restore()
}
