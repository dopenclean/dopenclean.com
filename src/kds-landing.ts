export function trackLanding(guide: HTMLElement) {
  const rect = guide.getBoundingClientRect()
  const measured = {x:rect.left+rect.width/2,y:rect.top+rect.height/2}
  const transform = getComputedStyle(guide).transform
  const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
  const hover = guide.getAnimations().find(animation => animation instanceof CSSAnimation &&
    (animation.animationName === 'kds-hover' || animation.animationName === 'oms-hover')) as CSSAnimation | undefined
  const tilt = Math.atan2(matrix.b,matrix.a)*180/Math.PI
  if (!hover) return () => ({point:measured, angle:tilt})
  const menu = hover.animationName === 'kds-hover'
  const duration = Number(hover.effect!.getComputedTiming().duration)
  const clock = Number(document.timeline.currentTime)
  const phase = Number(hover.currentTime)
  // The idle keyframes move vertically and rotate about the centre. Sample the
  // same cycle from its clock without measuring the hidden SVG on each frame.
  return (now: number) => {
    const cycle = ((phase + now - clock) % duration) / duration
    const lift = (1 - Math.cos(2*Math.PI*cycle)) / 2
    return {point:{x:measured.x, y:measured.y-matrix.f-(menu?7:4)*lift},
      angle:menu ? 6-3*lift : 0}
  }
}
