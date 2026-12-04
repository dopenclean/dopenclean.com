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
