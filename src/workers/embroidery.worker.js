import { renderEmbroidery } from '../utils/embroidery.js'

self.addEventListener('message', (event) => {
  const { data, height, options, output = 'fabric', preview = false, requestId, width } = event.data

  if (typeof OffscreenCanvas !== 'function') {
    self.postMessage({ output, preview, requestId, type: 'fallback' })
    return
  }

  try {
    const canvas = new OffscreenCanvas(width, height)
    if (typeof canvas.transferToImageBitmap !== 'function') {
      self.postMessage({ output, preview, requestId, type: 'fallback' })
      return
    }

    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('A worker 2D canvas context is unavailable.')
    }

    const imageData = new ImageData(new Uint8ClampedArray(data), width, height)
    const heightCanvas = output === 'product' ? new OffscreenCanvas(width, height) : null
    const heightContext = heightCanvas?.getContext('2d')
    if (heightCanvas && !heightContext) {
      throw new Error('A worker 2D canvas context is unavailable for the stitch height map.')
    }
    renderEmbroidery(context, imageData, { ...options, preview }, heightContext)
    const bitmap = canvas.transferToImageBitmap()
    const heightBitmap = heightCanvas?.transferToImageBitmap()

    self.postMessage(
      { bitmap, heightBitmap, height, output, preview, requestId, type: 'result', width },
      heightBitmap ? [bitmap, heightBitmap] : [bitmap],
    )
  } catch (error) {
    self.postMessage({
      message: error instanceof Error ? error.message : String(error),
      output,
      preview,
      requestId,
      type: 'error',
    })
  }
})
