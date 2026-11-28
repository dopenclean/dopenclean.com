const artSize = 1254

// Match the visible ghost and wand, excluding the WebP's transparent padding.
const inkTop = 266 / artSize
const inkBottom = 983 / artSize
const inkCenter = (298 + 846) / (2 * artSize)
const inkWidth = (846 - 298) / artSize
const bodyHeight = 100 * (inkBottom - inkTop)
const clearance = 7
const submerged = bodyHeight + clearance + 1

export const ghostArtwork = {
  width: inkWidth,
  height: inkBottom - inkTop,
  centerX: 1 - inkCenter,
  centerY: (inkTop + inkBottom) / 2,
}

export const inkImpact = { scaleX: 2.65, scaleY: 0.76 }
export const inkRiseEase = (time: number) => (1 - Math.cos(Math.PI * time)) / 2

export function inkRiseTimeAt(visibleFraction: number) {
  return Math.acos(1 - 2 * (1 + visibleFraction * bodyHeight) / submerged) / Math.PI
}

export function getInkMotion(stage: HTMLDivElement, dot: HTMLSpanElement, restingOffset: number) {
  const stageWidth = Number.parseFloat(getComputedStyle(stage).width)
  const dotWidth = Number.parseFloat(getComputedStyle(dot).width)
  const floor = restingOffset + (inkBottom + clearance / 100 - 0.5) * stageWidth
  const pool = {
    x: (0.5 - inkCenter) * stageWidth,
    scaleX: inkWidth * 1.2 * stageWidth / dotWidth,
    scaleY: 0.079 * stageWidth / dotWidth,
  }

  // Move the crop up by the same distance the image moves down to pin it to the ink.
  const clip = 100 * (1 - inkBottom) - clearance
  const aboveInk = { yPercent: 0, clipPath: `inset(0% 0% ${clip}% 0%)` }
  const belowInk = { yPercent: submerged, clipPath: `inset(0% 0% ${clip + submerged}% 0%)` }

  return { floor, pool, aboveInk, belowInk }
}
