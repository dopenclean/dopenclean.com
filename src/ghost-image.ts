type GhostDrawing = 'ghost' | 'punch' | 'flight'

export function ghostImage(pose: GhostDrawing) {
  const path = import.meta.env.BASE_URL + 'helper-' + pose
  return {
    src: path+'.webp',
    srcSet: path+'-512.webp 512w, '+path+'.webp 1254w',
    sizes: 'clamp(8.5rem, 28vw, 10.5rem)',
  }
}
