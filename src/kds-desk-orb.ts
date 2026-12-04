type Point = { x: number; y: number }

// Each horizontal slice of the mark curls inward at a different rate. Its
// blue field becomes the surface of the charge while the black ink twists away.
export function drawDeskOrb(ctx: CanvasRenderingContext2D, logo: HTMLImageElement,
  center: Point, side: number, morph: number, charge: number, burst: number, time: number) {
  ctx.save()
  ctx.translate(center.x,center.y)
  if (morph < 1) {
    ctx.save()
    ctx.rotate(-.26*morph)
    ctx.globalAlpha = 1-morph*morph
    const strips = 24
    const height = side*(1-.65*morph)
    ctx.beginPath()
    ctx.roundRect(-side/2,-height/2,side,height,height*(.2+.3*morph))
    ctx.clip()
    for (let i=0; i<strips; i++) {
      const band=(i+.5)/strips
      const width=side*(1-morph*(.32+.65*Math.abs(2*band-1)))
      const curl=Math.sin(band*2*Math.PI+4*morph)*side*.28*morph
      ctx.drawImage(logo,0,i*logo.naturalHeight/strips,logo.naturalWidth,logo.naturalHeight/strips,
        curl-width/2,height*(i/strips-.5),width,height/strips+.65)
    }
    ctx.restore()
  }
  const radius=side*.205*morph*(1+.12*charge+.055*Math.sin(time*13))*(1-burst)
  if (radius>.1) {
    ctx.save()
    ctx.scale(radius,radius)
    const light=ctx.createRadialGradient(-.19,-.22,.04,0,0,1)
    light.addColorStop(0,'#efffff')
    light.addColorStop(.27,'#a1f8ff')
    light.addColorStop(.56,'#47caff')
    light.addColorStop(.84,'#2872ef')
    light.addColorStop(1,'#183e9c')
    ctx.shadowColor='#189bff'
    ctx.shadowBlur=7+charge*8
    ctx.fillStyle=light
    ctx.beginPath(); ctx.arc(0,0,1,0,Math.PI*2); ctx.fill()
    ctx.shadowBlur=0
    for(let i=0;i<2;i++) {
      ctx.save()
      ctx.rotate(time*3.8+i*Math.PI)
      ctx.fillStyle=i===1?'#5edbff':'#d7ffff'
      ctx.beginPath()
      ctx.moveTo(-1.18,.62)
      ctx.quadraticCurveTo(-.62,1.03,.2,.61); ctx.lineTo(.06,.8)
      ctx.quadraticCurveTo(1.02,.51,1.21,-.46)
      ctx.quadraticCurveTo(1.13,.62,-.17,.97); ctx.lineTo(-.03,.77)
      ctx.quadraticCurveTo(-.82,1.12,-1.18,.62); ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  if (burst>0 && burst<1) {
    ctx.globalAlpha=1-burst
    for (let i=0; i<10; i++) {
      const a=i*Math.PI/5+.16*Math.sin(i*3)
      const travel=side*(.18+burst*(i%2?.83:.57))
      ctx.save()
      ctx.rotate(a); ctx.translate(travel,0)
      ctx.fillStyle=i%2?'#7ed8ff':'#d6fcff'
      ctx.beginPath(); ctx.moveTo(side*.14*(1-burst),0); ctx.lineTo(0,-1.8)
      ctx.lineTo(-side*.07,1); ctx.closePath(); ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
}
