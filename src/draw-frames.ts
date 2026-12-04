export function effectPixelRatio(desktopLimit: number) {
  const phone = matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)').matches
  return Math.min(devicePixelRatio, phone ? 1.25 : desktopLimit)
}

export function drawFrames(duration: number, draw: (progress: number) => void) {
  return new Promise<void>(resolve => {
    const start = performance.now()
    function frame(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      draw(progress)
      if (progress === 1) resolve()
      else requestAnimationFrame(frame)
    }
    frame(start)
  })
}
