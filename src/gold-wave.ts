const clamp = (v: number) => Math.max(0, Math.min(1, v))
const phase = (v: number, a: number, b: number) => clamp((v-a)/(b-a))
const smooth = (v: number) => v*v*(3-2*v)
const tau = Math.PI*2
const amber = '#be841d', deep = '#71471b', sun = '#ffe498', white = '#fff7d8'
const shark = new Path2D('M21 -2Q14 -9 3 -8Q-3 -18 -8 -16L-6 -7Q-15 -6 -20 -2L-29 -10L-26 -1L-30 7L-19 3Q-10 9 0 6L-4 13Q3 11 7 5Q16 3 21 -2Z')

function nibLight(ctx: CanvasRenderingContext2D, p: DOMPoint, power: number, clock: number) {
  if(power<=0) return
  ctx.save()
  ctx.translate(p.x,p.y)
  const radius=9+16*power
  const glow=ctx.createRadialGradient(0,0,1,0,0,radius)
  glow.addColorStop(0,'rgba(255,222,117,.93)')
  glow.addColorStop(.4,'rgba(246,180,51,.42)')
  glow.addColorStop(1,'rgba(240,174,50,0)')
  ctx.fillStyle=glow
  ctx.fillRect(-radius,-radius,2*radius,2*radius)
  // Draw the far halves behind the core and the near halves over it.
  ctx.rotate(-.62)
  ctx.scale(power, power)
  const spin = clock * 5
  const orbit = (lane: number, front: boolean) => {
    const radius = 16 + lane * 5
    const offset = spin + lane * 2.3
    for (let k = 0; k < 52; k++) {
      const angle = offset + k / 52 * tau
      if ((Math.sin(angle) > 0) !== front) continue
      const taper = Math.sin(Math.PI * k / 52)
      const next = angle + tau / 52
      const x = radius * Math.cos(angle)
      const y = radius * .47 * Math.sin(angle) + lane * 4 - 2
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(radius * Math.cos(next), radius * .47 * Math.sin(next) + lane * 4 - 2)
      ctx.lineWidth = (.45 + 3.2 * taper ** 2) * (front ? 1 : .76)
      ctx.strokeStyle = front ? (k > 27 && k < 40 ? white : sun) : amber
      ctx.stroke()
    }
    const tipX = radius * Math.cos(offset)
    const tipY = radius * .47 * Math.sin(offset) + lane * 4 - 2
    if ((Math.sin(offset) > 0) === front) {
      ctx.beginPath()
      ctx.ellipse(tipX * 1.16, tipY * 1.25, 1.9, 1.1, offset, 0, tau)
      ctx.fillStyle = amber
      ctx.fill()
    }
  }
  orbit(0, false)
  orbit(1, false)
  const core = ctx.createRadialGradient(-2, -2, 0, 0, 0, 9)
  core.addColorStop(0, white)
  core.addColorStop(.45, '#ffe597')
  core.addColorStop(1, '#d79b38')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(0, 0, 8.4 + .5*Math.sin(spin), 0, tau)
  ctx.fill()
  orbit(0, true)
  orbit(1, true)
  ctx.restore()
}

function stampRipples(ctx: CanvasRenderingContext2D, stamp: DOMRect, hit: DOMPoint, t: number) {
  if (t <= .34 || t >= .55) return
  const spread = phase(t, .34, .55)
  ctx.save()
  ctx.beginPath()
  ctx.rect(stamp.left + 4, stamp.top + 5, stamp.width - 8, stamp.height - 10)
  ctx.clip()
  for (let i = 0; i < 3; i++) {
    const radius = (spread * 1.25 - i * .14) * stamp.width
    if (radius <= 0) continue
    ctx.beginPath()
    ctx.ellipse(hit.x, hit.y, radius, radius * .64, -.12, 0, tau)
    ctx.strokeStyle = '#c9984370'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.strokeStyle = white
    ctx.lineWidth = 1.3
    ctx.stroke()
  }
  ctx.restore()
}

function inkTide(ctx: CanvasRenderingContext2D,t:number,hit:DOMPoint,dir:number){
  if(t<=.35 || t>=.99) return
  const width=innerWidth,height=innerHeight
  const runoff = phase(t, .585, .98)
  const surge = smooth(phase(t,.35,.548))
  const travel=(t-.4)*6
  const surface=(x:number, drain = runoff)=>height+78-(height+195)*surge
    +24*Math.sin(dir*(x-hit.x)/110-travel*2)
    +12*Math.sin(dir*(x-hit.x)/43-travel*4)
    + (height+260)*drain**1.46
    + Math.sin(Math.PI*drain) * (48*Math.sin(x/88+.7) + 22*Math.sin(x/39-travel))
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-8,height+8)
  for(let x=-8;x<width+12;x+=8)ctx.lineTo(x,surface(x))
  ctx.lineTo(width+12,height+8);ctx.closePath()
  const thinning = smooth(phase(runoff,.08,.65))
  const film = ctx.createLinearGradient(0,surface(hit.x)-55,0,surface(hit.x)+height*.8)
  film.addColorStop(0,`rgba(255,220,145,${1-.68*thinning})`)
  film.addColorStop(.26,`rgba(229,174,80,${1-.46*thinning})`)
  film.addColorStop(1,'#d9a346')
  ctx.fillStyle=film;ctx.fill();ctx.strokeStyle=runoff ? '#bc892f' : deep;ctx.lineWidth=2;ctx.stroke()
  ctx.clip()
  // Broad cel shadows travel under the foam. Each ribbon sweeps past at its own depth.
  for(let i=0;i<11;i++){
    const y=(i-2)*height/8+Math.sin(travel+i)*26+height*.42*runoff**2
    const shift=dir*(travel*(37+i*3)+i*61)%(width*.35)
    ctx.save();ctx.translate(shift,y);ctx.scale(width/620,1)
    ctx.beginPath();ctx.moveTo(-310,25)
    ctx.bezierCurveTo(-30,68,125,-58,332,4)
    ctx.bezierCurveTo(429,34,535,7,774,-19)
    ctx.bezierCurveTo(560,29,483,54,329,21)
    ctx.bezierCurveTo(152,-24,6,69,-310,25)
    ctx.globalAlpha = 1-thinning
    ctx.fillStyle=['#ae7328','#f5d184','#efbd61'][i%3];ctx.fill();ctx.restore()
  }
  if (runoff > 0) {
    ctx.globalAlpha = Math.sin(Math.PI*runoff)
    for (let i=-1; i*97 < width; i++) {
      const x = i*97+32*Math.sin(i*14)
      const y = surface(x)-15
      const length = 68+height*.38*(.5+.5*Math.sin(i*9.3))
      const bend = 13*Math.cos(i*2+runoff*4)
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.bezierCurveTo(x-22,y+32,x+bend+6,y+length*.54,x+bend,y+length)
      ctx.bezierCurveTo(x+bend+15,y+length*.4,x+14,y+18,x+28,y)
      ctx.fillStyle = i%2 ? '#fff0bd' : '#c18f44'
      ctx.fill()
    }
  }
  ctx.restore()
  if (t >= .585) {
    // Clinging films lag behind the heavier sheet, neck down and break into beads.
    for (let i=0; i*82 < width+82; i++) {
      const seed = .5 + .5*Math.sin(i*73.7+1)
      const x = i*82 + 36*seed
      const pinch = phase(runoff,.38+seed*.24,.56+seed*.24)
      const heightHeld = (36+seed*85)*Math.sin(Math.PI*runoff)
      const root = surface(x)+4
      const top = root-heightHeld
      const breadth = (10+seed*13)*(1-pinch)
      const bend = 8*Math.sin(i+runoff*4)
      ctx.fillStyle = '#e8ba66'
      if (breadth > .3) {
        ctx.beginPath()
        ctx.moveTo(x-breadth,root)
        ctx.bezierCurveTo(x+3,root-14,x+bend-9,top+6,x+bend-3,top)
        ctx.quadraticCurveTo(x+bend+5,top-5,x+bend+3,top+11)
        ctx.bezierCurveTo(x+bend-2,top+26,x+4,root-8,x+breadth,root+2)
        ctx.fill()
      }
      const release = .56 + seed*.24
      const fall = phase(runoff,release,1)
      const detachedY = surface(x,release)+4-(36+seed*85)*Math.sin(Math.PI*release)
      const beadY = runoff < release ? top : detachedY + (height+80-detachedY)*fall**2
      ctx.beginPath()
      ctx.ellipse(x-2,beadY,2.2+seed,3+seed*2+fall*4,0,0,tau)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x-3,beadY-2)
      ctx.lineTo(x-3,beadY)
      ctx.strokeStyle = white
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
    return
  }
  // Breaking lips follow the actual free surface, leaving open air between splashes.
  for(let i=-1;i<=Math.ceil(width/126)+1;i++){
    const x=i*126+dir*travel*44
    const y=surface(x)+4
    ctx.save();ctx.translate(x,y);ctx.scale(dir*(.7+.18*Math.sin(i)),.8+.22*Math.cos(i))
    ctx.fillStyle=sun;ctx.strokeStyle=deep;ctx.lineWidth=1.7
    const lip=new Path2D('M-74 10Q-29 7 -6 -22Q13 -48 34 -33Q44 -24 34 -16Q36 -32 23 -29Q12 -27 8 -12Q2 4 -22 11Z')
    ctx.fill(lip);ctx.stroke(lip)
    for(let j=0;j<3;j++){
      const u=(travel*.85+i*.37+j*.27+10)%1
      ctx.beginPath();ctx.ellipse(12+j*9+u*26,-17-29*4*u*(1-u),2+2*(1-u),4,-.6,0,tau)
      ctx.fillStyle=white;ctx.fill()
    }
    ctx.restore()
  }
}

export function goldWave(ctx:CanvasRenderingContext2D,tip:DOMPoint,launch:DOMPoint,hit:DOMPoint,t:number,
  preparation:number,opening:boolean,stamp:DOMRect,entry?:DOMPoint){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
  const dir=opening?1:-1
  const power=smooth(clamp(preparation))*(1-phase(t,.135,.26))
  nibLight(ctx,tip,power,preparation+t*4)
  const flight=phase(t,.135,.34)
  const dx=hit.x-launch.x,dy=hit.y-launch.y
  const bend=Math.min(68,Math.hypot(dx,dy)*.28)*dir
  const curve=(u:number)=>new DOMPoint(launch.x+dx*u,launch.y+dy*u-bend*Math.sin(Math.PI*u))
  if(t>=.135 && t<.40){
    const head=flight*(.48+.52*flight)
    const drain=phase(t,.34,.40)
    for(let i=0;i<3;i++){
      const start=Math.max(0,head-(.43-i*.065)*(1-drain))
      ctx.beginPath()
      for(let j=0;j<=24;j++){
        const u=start+(head-start)*j/24,p=curve(u)
        const y=p.y+(i-1)*6*Math.sin(j*Math.PI/24)
        if(j===0)ctx.moveTo(p.x,y);else ctx.lineTo(p.x,y)
      }
      ctx.lineWidth=(5-i*1.4)*(1-drain)+.1
      ctx.strokeStyle=[deep,amber,sun][i];ctx.stroke()
    }
    const p=curve(head)
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(dy-bend*Math.PI*Math.cos(Math.PI*head),dx))
    const size=(.42+.5*smooth(phase(t,.135,.18)))*(1-drain)
    ctx.scale(size,size);ctx.fillStyle=amber;ctx.strokeStyle=deep;ctx.lineWidth=2
    ctx.fill(shark);ctx.stroke(shark)
    ctx.fillStyle=white;ctx.fill(new Path2D('M-16 1Q1 5 19 -3Q9 6 -5 6Z'))
    ctx.beginPath();ctx.arc(12,-4,1.25,0,tau);ctx.fillStyle=deep;ctx.fill();ctx.restore()
  }
  if(t>.34 && t<.56){
    const u=phase(t,.34,.56)
    ctx.save();ctx.translate(hit.x,hit.y)
    for(let i=0;i<13;i++){
      const a=i*tau/13
      const r=(24+13*Math.sin(i*7))*(1-(1-u)**2)
      ctx.save();ctx.rotate(a);ctx.translate(r,0)
      ctx.fillStyle=i%2?amber:sun;ctx.strokeStyle=deep;ctx.lineWidth=.8
      const tail=16*(1-u)
      ctx.beginPath();ctx.moveTo(tail,0);ctx.quadraticCurveTo(-tail,6*(1-u),-tail,-1)
      ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
    }
    ctx.restore()
  }
  stampRipples(ctx,stamp,hit,t)
  inkTide(ctx,t,hit,dir)
  if(entry && opening && t>.85){
    const u=phase(t,.85,.985)
    ctx.fillStyle=amber;ctx.beginPath()
    ctx.arc(hit.x+(entry.x-hit.x)*u,hit.y+(entry.y-hit.y)*u*u-26*Math.sin(Math.PI*u),3.7*(1-phase(t,.985,1)),0,tau);ctx.fill()
  }
  ctx.restore()
}
