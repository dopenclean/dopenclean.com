const clamp = (v: number) => Math.max(0, Math.min(1, v))
const phase = (v: number, a: number, b: number) => clamp((v-a)/(b-a))
const smooth = (v: number) => v*v*(3-2*v)
const tau = Math.PI*2
const amber = '#be841d', deep = '#71471b', sun = '#ffe498', white = '#fff7d8'
const lip = new Path2D('M-74 10Q-29 7 -6 -22Q13 -48 34 -33Q44 -24 34 -16Q36 -32 23 -29Q12 -27 8 -12Q2 4 -22 11Z')

export function nibLight(ctx: CanvasRenderingContext2D, p: DOMPoint, power: number, clock: number) {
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
    // Draw a tapered strip at each depth in a single fill. Its cut and
    // highlight travel with the current around the luminous centre.
    const start=front ? 0 : Math.PI
    ctx.beginPath()
    for (const side of [-1,1]) {
      for (let i=0; i<=18; i++) {
        const step=side<0 ? i/18 : 1-i/18
        const a=start+step*Math.PI
        const thickness=.35+2.2*(.5-.5*Math.cos(a-offset))
        const cos=Math.cos(a), sin=Math.sin(a)
        const x=(radius+side*thickness)*cos
        const y=(radius*.47+side*thickness)*sin+lane*4-2
        if (side<0 && i===0) ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
    }
    ctx.closePath();ctx.fillStyle=front ? sun : amber;ctx.fill()
    const glint=start+Math.PI*(.5+.28*Math.sin(offset))
    ctx.beginPath()
    ctx.ellipse(0,lane*4-2,radius,radius*.47,0,glint-.19,glint+.19)
    ctx.strokeStyle=front ? white : sun;ctx.lineWidth=1.3;ctx.stroke()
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

function inkTide(ctx: CanvasRenderingContext2D,t:number,hit:DOMPoint,dir:number,width:number,height:number){
  if(t<=.35 || t>=.99) return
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
  film.addColorStop(0,'#ffdc91')
  film.addColorStop(.26,'#e5ae50')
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
    ctx.fill(lip);ctx.stroke(lip)
    for(let j=0;j<3;j++){
      const u=(travel*.85+i*.37+j*.27+10)%1
      ctx.beginPath();ctx.ellipse(12+j*9+u*26,-17-29*4*u*(1-u),2+2*(1-u),4,-.6,0,tau)
      ctx.fillStyle=white;ctx.fill()
    }
    ctx.restore()
  }
}

// A hooked leading edge and a thin broken rim keep the cut legible at phone size.
const slashEdge = new Path2D('M-27 -29C-4 -27 12 -17 13 -3C16 12 0 22 -32 28C-15 20 -5 14 -3 7C1 -4 -8 -18 -27 -29Z')
const slashFoam = new Path2D('M-24 -27C-4 -24 9 -14 10 -5Q4 -17 -10 -19L-8 -16ZM8 3Q12 15 -18 23Q1 15 8 3Z')

export function goldSlash(ctx:CanvasRenderingContext2D, launch:DOMPoint, bend:DOMPoint, hit:DOMPoint,
  ms:number, release:number, impact:number, opening:boolean) {
  if(ms<=release || ms>=impact+85) return
  const flight=phase(ms,release,impact)
  const head=flight*(.56+.44*flight)
  const collapse=smooth(phase(ms,impact,impact+85))
  const tail=Math.max(0,head-.55*(1-collapse))
  const side=opening ? 1 : -1
  const scale=Math.min(1,Math.max(.58,Math.hypot(hit.x-launch.x,hit.y-launch.y)/290))
  const width=scale*(.32+.68*smooth(phase(flight,0,.23)))*(1-collapse)
  ctx.save()
  ctx.lineJoin='round'
  // Draw the ribbon from the actual wand arc. The tail catches the leading
  // edge after contact, giving the water a couple of frames of follow-through.
  for(let lane=0;lane<2;lane++){
    ctx.beginPath()
    for(const edge of [-1,1]){
      for(let i=0;i<=16;i++){
        const j=edge<0 ? i/16 : 1-i/16
        const u=tail+(head-tail)*j, v=1-u
        const x=v*v*launch.x+2*v*u*bend.x+u*u*hit.x
        const y=v*v*launch.y+2*v*u*bend.y+u*u*hit.y
        const dx=v*(bend.x-launch.x)+u*(hit.x-bend.x)
        const dy=v*(bend.y-launch.y)+u*(hit.y-bend.y)
        const normal=1/Math.max(1,Math.hypot(dx,dy))
        const offset=side*width*((lane===0?15:-10)*Math.sin(j*Math.PI*1.3)
          +edge*(lane===0?4.3:1.6)*Math.sin(j*Math.PI))
        const px=x-dy*normal*offset, py=y+dx*normal*offset
        if(i===0 && edge<0) ctx.moveTo(px,py)
        else ctx.lineTo(px,py)
      }
    }
    ctx.closePath();ctx.fillStyle=lane===0 ? '#e4a63a' : '#be8327';ctx.fill()
  }
  const v=1-head
  ctx.translate(v*v*launch.x+2*v*head*bend.x+head*head*hit.x,v*v*launch.y+2*v*head*bend.y+head*head*hit.y)
  ctx.rotate(Math.atan2(v*(bend.y-launch.y)+head*(hit.y-bend.y),v*(bend.x-launch.x)+head*(hit.x-bend.x)))
  ctx.scale(width,width*side)
  ctx.translate(-13,3)
  ctx.fillStyle='#eeb64d';ctx.strokeStyle=deep;ctx.lineWidth=1.35
  ctx.fill(slashEdge);ctx.stroke(slashEdge);ctx.fillStyle=white;ctx.fill(slashFoam)
  for(let i=0;i<6;i++){
    const age=(flight*1.4+i*.37)%1
    ctx.beginPath();ctx.ellipse(-9-age*34,(i%2?1:-1)*(13+age*(12+i*2)),3.7-2*age,1.3,-.4,0,tau)
    ctx.fillStyle=i%2 ? sun : amber;ctx.fill()
  }
  ctx.restore()
}

export function goldWater(ctx:CanvasRenderingContext2D,hit:DOMPoint,t:number,
  stamp:DOMRect, opening:boolean, viewport:{width:number;height:number}, entry?:DOMPoint){
  if (t<.34) return
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
  if(t>.34 && t<.56){
    const u=phase(t,.34,.56)
    ctx.save();ctx.translate(hit.x,hit.y)
    for(let i=0;i<11;i++){
      const a=-Math.PI+.18+i*(Math.PI-.36)/10
      const r=(32+24*Math.sin(i*7)**2)*(1-(1-u)**2)
      ctx.save();ctx.rotate(a);ctx.translate(r,0)
      ctx.fillStyle=i%2?amber:sun;ctx.strokeStyle=deep;ctx.lineWidth=.8
      const tail=16*(1-u)
      ctx.beginPath();ctx.moveTo(tail,0);ctx.bezierCurveTo(-2,1,-tail,7*(1-u),-tail,2)
      ctx.quadraticCurveTo(-tail,-3,tail,0)
      ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
    }
    ctx.restore()
  }
  stampRipples(ctx,stamp,hit,t)
  inkTide(ctx,t,hit,opening ? 1 : -1,viewport.width,viewport.height)
  if(entry && t>.85){
    const u=phase(t,.85,.985)
    ctx.fillStyle=amber;ctx.beginPath()
    ctx.arc(hit.x+(entry.x-hit.x)*u,hit.y+(entry.y-hit.y)*u*u-26*Math.sin(Math.PI*u),3.7*(1-phase(t,.985,1)),0,tau);ctx.fill()
  }
  ctx.restore()
}
