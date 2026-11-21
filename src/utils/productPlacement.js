export function getSizeLimits(product, placement, aspectRatio) {
  const { bounds } = placement
  const maxWidth = Math.min(bounds.width, bounds.height * aspectRatio)
  const max = Math.min(product.range[1], maxWidth / product.pixelsPerCm)
  return { min: Math.min(product.range[0], max), max }
}

export function clampPlacement(product, placement, value, aspectRatio) {
  const limits = getSizeLimits(product, placement, aspectRatio)
  const size = Math.max(limits.min, Math.min(limits.max, value.size))
  const width = size * product.pixelsPerCm
  const height = width / aspectRatio
  const { bounds } = placement
  return {
    size,
    x: Math.max(bounds.x + width / 2, Math.min(bounds.x + bounds.width - width / 2, value.x)),
    y: Math.max(bounds.y + height / 2, Math.min(bounds.y + bounds.height - height / 2, value.y)),
  }
}

export function getInitialPlacement(product, placement, aspectRatio) {
  return clampPlacement(product, placement, placement, aspectRatio)
}

export function stitchNormalPixels(heights, width, height) {
  const normals = new Uint8ClampedArray(width * height * 4)
  const sample = (x, y) => heights[(y * width + x) * 4 + 3] / 255
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = sample(Math.min(width - 1, x + 1), y) - sample(Math.max(0, x - 1), y)
      const dy = sample(x, Math.min(height - 1, y + 1)) - sample(x, Math.max(0, y - 1))
      const length = Math.hypot(dx, dy, 1)
      const offset = (y * width + x) * 4
      normals[offset] = Math.round((1 - dx / length) * 127.5)
      normals[offset + 1] = Math.round((1 + dy / length) * 127.5)
      normals[offset + 2] = Math.round((1 + 1 / length) * 127.5)
      normals[offset + 3] = 255
    }
  }
  return normals
}

export function cropEmbroidery(canvas, heightCanvas = null) {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('A 2D canvas context is unavailable for the embroidery layer.')
  const { width, height } = canvas
  const pixels = context.getImageData(0, 0, width, height).data
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3] > 8) {
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
  }
  if (right < left) throw new Error('The embroidery layer is empty.')
  const cropped = document.createElement('canvas')
  cropped.width = right - left + 1
  cropped.height = bottom - top + 1
  const croppedContext = cropped.getContext('2d')
  if (!croppedContext) throw new Error('A 2D canvas context is unavailable for the cropped embroidery.')
  croppedContext.drawImage(canvas, left, top, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height)
  let normalCanvas = null
  if (heightCanvas) {
    const heightContext = heightCanvas.getContext('2d', { willReadFrequently: true })
    if (!heightContext) throw new Error('A 2D canvas context is unavailable for the stitch height map.')
    const heights = heightContext.getImageData(left, top, cropped.width, cropped.height)
    normalCanvas = document.createElement('canvas')
    normalCanvas.width = cropped.width
    normalCanvas.height = cropped.height
    const normalContext = normalCanvas.getContext('2d')
    if (!normalContext) throw new Error('A 2D canvas context is unavailable for the stitch normal map.')
    const normals = normalContext.createImageData(cropped.width, cropped.height)
    normals.data.set(stitchNormalPixels(heights.data, cropped.width, cropped.height))
    normalContext.putImageData(normals, 0, 0)
  }
  return { url: cropped.toDataURL('image/png'), canvas: cropped, normalCanvas, aspectRatio: cropped.width / cropped.height }
}
