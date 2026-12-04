type Point = { x: number; y: number }

// The folded silhouette and narrow core are shared with the two-logo merge.
export function drawKdsBolt(ctx: CanvasRenderingContext2D, from: Point, to: Point,
  power: number, seconds: number, seed: number) {
  if (power <= 0) return
  const dx = to.x - from.x, dy = to.y - from.y
  const length = Math.max(1, Math.hypot(dx, dy))
  const width = Math.min(14, length * .095)
  const elbow = .42 + .055 * Math.sin(seconds * 19 + seed * 3)
  const bend = .85 + .34 * Math.cos(seconds * 14 + seed)
  const ribbon = new Path2D()
  ribbon.moveTo(0, 0)
  ribbon.quadraticCurveTo(.22, -.34, elbow, -bend)
  ribbon.lineTo(elbow - .045, .36)
  ribbon.quadraticCurveTo(.65, -.38, .73, -.46)
  ribbon.lineTo(.70, .07)
  ribbon.lineTo(1, 0)
  ribbon.lineTo(.67, .54)
  ribbon.lineTo(.68, .04)
  ribbon.quadraticCurveTo(.60, -.20, elbow - .11, 1.12)
  ribbon.lineTo(elbow - .083, -bend * .42)
  ribbon.quadraticCurveTo(.2, -.14, 0, 0)
  ribbon.closePath()

  ctx.save()
  ctx.translate(from.x, from.y)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.scale(length, width)
  ctx.globalAlpha = power
  ctx.fillStyle = '#37bfff'
  ctx.shadowColor = '#226cff'
  ctx.shadowBlur = 6
  ctx.fill(ribbon)
  ctx.shadowBlur = 0
  ctx.scale(1, .49)
  ctx.fillStyle = '#d9ffff'
  ctx.fill(ribbon)
  ctx.restore()
}
