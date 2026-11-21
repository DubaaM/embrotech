export const CAP_REGION_WIDTH_CM = 16

export function getCapRegion(box) {
  const width = (box.max.x - box.min.x) * 0.75
  const top = box.max.y - (box.max.y - box.min.y) * 0.018
  return { width, top, bottom: top - width * 220 / 180 }
}
