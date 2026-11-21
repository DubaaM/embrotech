import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import sampleLogo from '../assets/sandbox/sample-logo.svg'
import ColorEditor from '../components/sandbox/ColorEditor.jsx'
import EmbroideryStudio from '../components/sandbox/EmbroideryStudio.jsx'
import { sandboxProducts } from '../data/sandboxProducts.js'
import { isValidGarmentColor } from '../data/garmentViewerConfig.js'
import { MAX_THREAD_COLORS } from '../data/threadColors.js'
import {
  loadImageData,
  renderEmbroidery,
  resizeImageData,
} from '../utils/embroidery.js'
import { inspectSvgColors, replaceSvgColors } from '../utils/svgColors.js'
import { cropEmbroidery } from '../utils/productPlacement.js'
import { clearSandboxSession, readSandboxSession, saveSandboxSession } from '../utils/sandboxStorage.js'

const ProductPreview = lazy(() => import('../components/sandbox/ProductPreview.jsx'))

const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_SVG_FILE_SIZE = 2 * 1024 * 1024
const FALLBACK_IMAGE_SIDE = 600
const PREVIEW_IMAGE_SIDE = 480
const PRODUCT_IMAGE_SIDE = 1024
const MOBILE_PRODUCT_IMAGE_SIDE = 768
const FILE_TYPES = {
  svg: { mimeType: 'image/svg+xml', isSvg: true },
  png: { mimeType: 'image/png', isSvg: false },
  jpg: { mimeType: 'image/jpeg', isSvg: false },
  jpeg: { mimeType: 'image/jpeg', isSvg: false },
  webp: { mimeType: 'image/webp', isSvg: false },
}
const IMAGE_ERROR_KEYS = {
  'svg-unsupported': 'sandbox.errors.svgUnsupported',
  'svg-invalid': 'sandbox.errors.svgInvalid',
  'svg-dimensions': 'sandbox.errors.svgDimensions',
  'svg-render': 'sandbox.errors.svgRender',
  'image-read': 'sandbox.errors.imageRead',
}

const FABRICS = [
  { id: 'cream', color: '#FEF3E2' },
  { id: 'black', color: '#000000' },
  { id: 'navy', color: '#14263F' },
  { id: 'white', color: '#FFFFFF' },
  { id: 'brown', color: '#2A1A0E' },
]

const INITIAL_PRODUCT_STATE = { product: 'tshirt', placement: 'leftChest', adjustments: {} }

function restoreProductState(saved) {
  const product = Object.hasOwn(sandboxProducts, saved?.product) ? saved.product : 'tshirt'
  const placements = sandboxProducts[product].placements
  const placement = Object.hasOwn(placements, saved?.placement) ? saved.placement : Object.keys(placements)[0]
  const adjustments = {}
  for (const [productId, definition] of Object.entries(sandboxProducts)) {
    for (const placementId of Object.keys(definition.placements)) {
      const key = `${productId}:${placementId}`
      const value = saved?.adjustments?.[key]
      if (value && [value.x, value.y, value.size].every(Number.isFinite)) {
        adjustments[key] = { x: value.x, y: value.y, size: value.size }
      }
    }
  }
  const garmentColor = isValidGarmentColor(saved?.garmentColor)
    ? saved.garmentColor.toUpperCase()
    : undefined
  return { product, placement, adjustments, ...(garmentColor ? { garmentColor } : {}) }
}

function validateFile(file, t) {
  const extension = file.name.split('.').pop()?.toLowerCase()
  const fileType = FILE_TYPES[extension]
  const mimeType = (file.type ?? '').toLowerCase().split(';')[0].trim()

  if (!fileType || mimeType !== fileType.mimeType) {
    return { error: t('sandbox.errors.fileType'), isSvg: false }
  }
  if (file.size > (fileType.isSvg ? MAX_SVG_FILE_SIZE : MAX_FILE_SIZE)) {
    return {
      error: t(
        fileType.isSvg
          ? 'sandbox.errors.svgFileSize'
          : 'sandbox.errors.rasterFileSize',
      ),
      isSvg: fileType.isSvg,
    }
  }

  return { error: '', isSvg: fileType.isSvg }
}

function createThumbnailUrl(imageData) {
  const canvas = document.createElement('canvas')
  canvas.width = imageData.width
  canvas.height = imageData.height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('A 2D canvas context is unavailable for the SVG thumbnail.')
  }

  context.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

function Sandbox() {
  const { t } = useTranslation()
  const { language } = useParams()
  const [sourceImageData, setSourceImageData] = useState(null)
  const [sourceFile, setSourceFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isSvgFile, setIsSvgFile] = useState(false)
  const [svgHasText, setSvgHasText] = useState(false)
  const [svgColorInfo, setSvgColorInfo] = useState(null)
  const [colorReplacements, setColorReplacements] = useState({})
  const [isColorPreviewUpdate, setIsColorPreviewUpdate] = useState(false)
  const [status, setStatus] = useState('empty')
  const [errorMessage, setErrorMessage] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [threadColors, setThreadColors] = useState(4)
  const [threadColorsAutomatic, setThreadColorsAutomatic] = useState(true)
  const [fabricId, setFabricId] = useState('cream')
  const [density, setDensity] = useState(2)
  const [treatWhiteAsBackground, setTreatWhiteAsBackground] = useState(true)
  const [quality, setQuality] = useState('realistic')
  const [relief, setRelief] = useState(55)
  const [hasPreview, setHasPreview] = useState(false)
  const [step, setStep] = useState('editor')
  const [productState, setProductState] = useState(INITIAL_PRODUCT_STATE)
  const [productArtwork, setProductArtwork] = useState(null)
  const [productError, setProductError] = useState('')
  const [storageReady, setStorageReady] = useState(false)
  const [storageError, setStorageError] = useState('')

  const fileInputRef = useRef(null)
  const canvasRef = useRef(null)
  const editorMainRef = useRef(null)
  const workerRef = useRef(null)
  const latestRequestRef = useRef(0)
  const uploadRequestRef = useRef(0)
  const colorRequestRef = useRef(0)
  const colorEditTimerRef = useRef(0)
  const originalSvgTextRef = useRef('')
  const colorReplacementsRef = useRef({})
  const sourceImageDataRef = useRef(null)
  const optionsRef = useRef(null)
  const fallbackRenderRef = useRef(null)
  const handleFileRef = useRef(null)
  const translateRef = useRef(t)
  const objectUrlRef = useRef('')
  const productPendingRef = useRef(false)
  const storageTimerRef = useRef(0)
  const storageQueueRef = useRef(Promise.resolve())

  const selectedFabric = FABRICS.find((fabric) => fabric.id === fabricId)

  useEffect(() => {
    if (!storageReady) return undefined
    document.body.classList.add('embrotech-studio-mode')
    return () => document.body.classList.remove('embrotech-studio-mode')
  }, [storageReady])

  function showProcessingError(error) {
    console.error('Embroidery preview could not be rendered.', error)
    setErrorMessage(translateRef.current('sandbox.errors.processing'))
    setStatus('error')
  }

  function showProductError(error) {
    console.error('The product embroidery layer could not be rendered.', error)
    productPendingRef.current = false
    setProductError(translateRef.current('sandbox.product.errors.processing'))
  }

  function queueStorage(action) {
    storageQueueRef.current = storageQueueRef.current
      .then(action)
      .then(() => setStorageError(''))
      .catch((error) => {
        console.error('Sandbox storage could not be updated.', error)
        setStorageError(translateRef.current('sandbox.product.errors.storage'))
      })
    return storageQueueRef.current
  }

  function persistCurrentSession() {
    if (!sourceFile) return
    window.clearTimeout(storageTimerRef.current)
    const snapshot = {
      version: 1,
      file: { blob: sourceFile, name: sourceFile.name, type: sourceFile.type },
      options: { threadColors, threadColorsAutomatic, fabricId, density, treatWhiteAsBackground, quality, relief },
      colorReplacements,
      productState,
      step,
    }
    return queueStorage(() => saveSandboxSession(snapshot))
  }

  function clearSvgColorEditor() {
    colorRequestRef.current += 1
    window.clearTimeout(colorEditTimerRef.current)
    colorEditTimerRef.current = 0
    originalSvgTextRef.current = ''
    colorReplacementsRef.current = {}
    setSvgColorInfo(null)
    setColorReplacements({})
    setIsColorPreviewUpdate(false)
  }

  function renderFallback(requestId, preview = false, output = 'fabric') {
    const imageData = sourceImageDataRef.current
    if (!imageData || requestId !== latestRequestRef.current) {
      return
    }

    try {
      const smallerImage = resizeImageData(
        imageData,
        preview ? PREVIEW_IMAGE_SIDE : FALLBACK_IMAGE_SIDE,
      )
      const canvas = output === 'product' ? document.createElement('canvas') : canvasRef.current
      if (!canvas) {
        return
      }

      canvas.width = smallerImage.width
      canvas.height = smallerImage.height
      const context = canvas.getContext('2d')
      if (!context) {
        throw new Error('A 2D canvas context is unavailable for the preview.')
      }
      const heightCanvas = output === 'product' ? document.createElement('canvas') : null
      if (heightCanvas) {
        heightCanvas.width = smallerImage.width
        heightCanvas.height = smallerImage.height
      }
      const heightContext = heightCanvas?.getContext('2d')
      if (heightCanvas && !heightContext) {
        throw new Error('A 2D canvas context is unavailable for the stitch height map.')
      }

      renderEmbroidery(context, smallerImage, {
        ...optionsRef.current,
        preview,
        transparentBackground: output === 'product',
      }, heightContext)
      if (requestId === latestRequestRef.current) {
        if (output === 'product') {
          setProductArtwork({
            ...cropEmbroidery(canvas, heightCanvas),
            relief: optionsRef.current.relief,
            density: optionsRef.current.density,
          })
          productPendingRef.current = false
          return
        }
        setHasPreview(true)
        if (!preview) {
          setStatus('done')
        }
      }
    } catch (error) {
      if (requestId === latestRequestRef.current) {
        if (output === 'product') showProductError(error)
        else showProcessingError(error)
      }
    }
  }

  function clearPreview() {
    window.clearTimeout(storageTimerRef.current)
    queueStorage(clearSandboxSession)
    clearSvgColorEditor()
    uploadRequestRef.current += 1
    latestRequestRef.current += 1
    sourceImageDataRef.current = null
    if (canvasRef.current) {
      canvasRef.current.width = 0
      canvasRef.current.height = 0
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }

    setSourceImageData(null)
    setSourceFile(null)
    setPreviewUrl('')
    setIsSvgFile(false)
    setSvgHasText(false)
    setErrorMessage('')
    setStatus('empty')
    setIsDragging(false)
    setTreatWhiteAsBackground(true)
    setThreadColors(4)
    setThreadColorsAutomatic(true)
    setFabricId('cream')
    setDensity(2)
    setQuality('realistic')
    setRelief(55)
    setHasPreview(false)
    setStep('editor')
    setProductState(INITIAL_PRODUCT_STATE)
    setProductArtwork(null)
    setProductError('')
    productPendingRef.current = false
  }

  function beginReprocessing() {
    if (sourceImageDataRef.current) {
      setIsColorPreviewUpdate(false)
      setErrorMessage('')
      setStatus('processing')
    }
  }

  function scheduleSvgColorUpdate(nextReplacements) {
    colorReplacementsRef.current = nextReplacements
    setColorReplacements(nextReplacements)
    setIsColorPreviewUpdate(true)
    setErrorMessage('')
    setStatus('processing')
    latestRequestRef.current += 1
    colorRequestRef.current += 1
    const requestId = colorRequestRef.current
    window.clearTimeout(colorEditTimerRef.current)
    colorEditTimerRef.current = window.setTimeout(async () => {
      try {
        const editedSvg = replaceSvgColors(
          originalSvgTextRef.current,
          nextReplacements,
        )
        const editedFile = new File([editedSvg], sourceFile?.name ?? 'edited.svg', {
          type: 'image/svg+xml',
        })
        const { imageData } = await loadImageData(editedFile)
        if (requestId !== colorRequestRef.current) {
          return
        }

        setPreviewUrl(createThumbnailUrl(imageData))
        sourceImageDataRef.current = imageData
        setSourceImageData(imageData)
      } catch (error) {
        if (requestId === colorRequestRef.current) {
          console.error('The edited SVG could not be loaded.', error)
          const errorKey =
            IMAGE_ERROR_KEYS[error?.name] ?? 'sandbox.errors.svgRender'
          setErrorMessage(t(errorKey))
          setStatus('error')
        }
      }
    }, 250)
  }

  function handleSvgColorChange(sourceColor, replacement) {
    const nextReplacements = { ...colorReplacementsRef.current }
    if (!replacement || replacement.toLowerCase() === sourceColor.toLowerCase()) {
      delete nextReplacements[sourceColor]
    } else {
      nextReplacements[sourceColor] = replacement
    }
    scheduleSvgColorUpdate(nextReplacements)
  }

  function resetSvgColors() {
    if (Object.keys(colorReplacementsRef.current).length) {
      scheduleSvgColorUpdate({})
    }
  }

  async function handleFile(file, restored = null) {
    if (!file) {
      return false
    }

    if (!restored) {
      window.clearTimeout(storageTimerRef.current)
      queueStorage(clearSandboxSession)
    }
    const wasSvgFile = isSvgFile
    clearSvgColorEditor()
    const uploadRequest = uploadRequestRef.current + 1
    uploadRequestRef.current = uploadRequest
    latestRequestRef.current += 1
    sourceImageDataRef.current = null

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }

    setSourceImageData(null)
    setSourceFile(null)
    setPreviewUrl('')
    setIsSvgFile(false)
    setSvgHasText(false)
    setHasPreview(false)
    setErrorMessage('')

    const validation = validateFile(file, t)
    if (validation.error) {
      if (wasSvgFile) {
        setTreatWhiteAsBackground(true)
      }
      setErrorMessage(validation.error)
      setStatus('error')
      return false
    }

    setIsSvgFile(validation.isSvg)
    if (validation.isSvg) {
      setTreatWhiteAsBackground(false)
    } else if (wasSvgFile) {
      setTreatWhiteAsBackground(true)
    }
    if (restored?.options) {
      const options = restored.options
      setThreadColors(Number.isInteger(options.threadColors) && options.threadColors >= 2 && options.threadColors <= MAX_THREAD_COLORS ? options.threadColors : 4)
      setThreadColorsAutomatic(Boolean(options.threadColorsAutomatic))
      setFabricId(FABRICS.some((fabric) => fabric.id === options.fabricId) ? options.fabricId : 'cream')
      setDensity([1, 2, 3].includes(options.density) ? options.density : 2)
      setQuality(['simple', 'realistic'].includes(options.quality) ? options.quality : 'realistic')
      setRelief(Number.isFinite(options.relief) && options.relief >= 0 && options.relief <= 100 ? options.relief : 55)
      setTreatWhiteAsBackground(Boolean(options.treatWhiteAsBackground))
    }

    if (!validation.isSvg) {
      const imageUrl = URL.createObjectURL(file)
      objectUrlRef.current = imageUrl
      setPreviewUrl(imageUrl)
    }
    setSourceFile(file)
    setStatus('processing')

    try {
      const svgText = validation.isSvg ? await file.text() : ''
      const replacements = validation.isSvg && restored?.colorReplacements && typeof restored.colorReplacements === 'object'
        ? Object.fromEntries(Object.entries(restored.colorReplacements).filter(([key, value]) => /^#[0-9a-f]{6}$/i.test(key) && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)))
        : {}
      const editedFile = Object.keys(replacements).length
        ? new File([replaceSvgColors(svgText, replacements)], file.name, { type: 'image/svg+xml' })
        : file
      const { hasText, imageData } = await loadImageData(editedFile)
      if (uploadRequest !== uploadRequestRef.current) {
        return false
      }

      if (validation.isSvg) {
        const colorInfo = inspectSvgColors(svgText)
        if (uploadRequest !== uploadRequestRef.current) {
          return false
        }
        const shouldAutoSetThreadColors =
          !restored || restored.options?.threadColorsAutomatic !== false
        if (shouldAutoSetThreadColors && !colorInfo.hasUneditableColors) {
          setThreadColors(Math.max(2, Math.min(MAX_THREAD_COLORS, colorInfo.colors.length)))
          setThreadColorsAutomatic(true)
        } else if (shouldAutoSetThreadColors) {
          setThreadColorsAutomatic(false)
        }
        originalSvgTextRef.current = svgText
        colorReplacementsRef.current = replacements
        setColorReplacements(replacements)
        setSvgColorInfo(colorInfo)
        setPreviewUrl(createThumbnailUrl(imageData))
        setSvgHasText(hasText)
      }
      sourceImageDataRef.current = imageData
      setSourceImageData(imageData)
      return true
    } catch (error) {
      if (uploadRequest === uploadRequestRef.current) {
        console.error('The selected image could not be loaded.', error)
        const errorKey =
          IMAGE_ERROR_KEYS[error?.name] ??
          (validation.isSvg
            ? 'sandbox.errors.svgRender'
            : 'sandbox.errors.imageRead')
        setErrorMessage(t(errorKey))
        setStatus('error')
      }
      return false
    }
  }

  async function loadSample() {
    clearSvgColorEditor()
    const uploadRequest = uploadRequestRef.current + 1
    uploadRequestRef.current = uploadRequest
    latestRequestRef.current += 1
    setSourceImageData(null)
    sourceImageDataRef.current = null
    setSourceFile(null)
    setPreviewUrl('')
    setIsSvgFile(false)
    setSvgHasText(false)
    setHasPreview(false)
    setErrorMessage('')
    setStatus('processing')
    setTreatWhiteAsBackground(true)

    try {
      const response = await fetch(sampleLogo)
      if (!response.ok) {
        throw new Error(`Sample image request failed with status ${response.status}.`)
      }

      const file = new File([await response.blob()], 'sample-logo.svg', {
        type: 'image/svg+xml',
      })
      if (uploadRequest === uploadRequestRef.current) {
        await handleFile(file)
      }
    } catch (error) {
      if (uploadRequest === uploadRequestRef.current) {
        console.error('The sample embroidery image could not be loaded.', error)
        setErrorMessage(t('sandbox.errors.sample'))
        setStatus('error')
      }
    }
  }

  useEffect(() => {
    optionsRef.current = {
      density,
      fabricColor: selectedFabric.color,
      quality,
      relief,
      threadColors,
      treatWhiteAsBackground,
    }
    translateRef.current = t
    fallbackRenderRef.current = renderFallback
    handleFileRef.current = handleFile
  })

  useEffect(() => {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
      return undefined
    }

    let worker
    try {
      worker = new Worker(
        new URL('../workers/embroidery.worker.js', import.meta.url),
        { type: 'module' },
      )
    } catch (error) {
      console.error('The embroidery worker could not be started.', error)
      return undefined
    }

    workerRef.current = worker
    worker.addEventListener('message', (event) => {
      const result = event.data
      if (result.requestId !== latestRequestRef.current) {
        result.bitmap?.close()
        result.heightBitmap?.close()
        return
      }

      if (result.type === 'fallback') {
        worker.terminate()
        if (workerRef.current === worker) {
          workerRef.current = null
        }
        fallbackRenderRef.current?.(result.requestId, result.preview, result.output)
        return
      }

      if (result.type === 'error') {
        console.error('The embroidery worker could not render the preview.', result.message)
        worker.terminate()
        if (workerRef.current === worker) {
          workerRef.current = null
        }
        fallbackRenderRef.current?.(result.requestId, result.preview, result.output)
        return
      }

      if (result.type === 'result') {
        if (result.output === 'product') {
          try {
            const canvas = document.createElement('canvas')
            canvas.width = result.width
            canvas.height = result.height
            const context = canvas.getContext('2d')
            if (!context) throw new Error('A 2D canvas context is unavailable for the product embroidery.')
            context.drawImage(result.bitmap, 0, 0)
            if (!result.heightBitmap) throw new Error('The stitch height map is missing.')
            const heightCanvas = document.createElement('canvas')
            heightCanvas.width = result.width
            heightCanvas.height = result.height
            const heightContext = heightCanvas.getContext('2d')
            if (!heightContext) throw new Error('A 2D canvas context is unavailable for the stitch height map.')
            heightContext.drawImage(result.heightBitmap, 0, 0)
            setProductArtwork({
              ...cropEmbroidery(canvas, heightCanvas),
              relief: optionsRef.current.relief,
              density: optionsRef.current.density,
            })
            productPendingRef.current = false
          } catch (error) {
            showProductError(error)
          } finally {
            result.bitmap.close()
            result.heightBitmap?.close()
          }
          return
        }
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')
        if (!canvas || !context) {
          result.bitmap.close()
          showProcessingError(new Error('A 2D canvas context is unavailable for the preview.'))
          return
        }

        canvas.width = result.width
        canvas.height = result.height
        canvas.getContext('2d')?.drawImage(result.bitmap, 0, 0)
        result.bitmap.close()
        setHasPreview(true)
        if (!result.preview) {
          setStatus('done')
        }
      }
    })
    worker.addEventListener('error', (event) => {
      console.error('The embroidery worker encountered an error.', event.message)
      if (workerRef.current === worker) {
        workerRef.current = null
      }
      worker.terminate()
      fallbackRenderRef.current?.(latestRequestRef.current, false, productPendingRef.current ? 'product' : 'fabric')
    })

    return () => {
      worker.terminate()
      if (workerRef.current === worker) {
        workerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!sourceImageData || !storageReady) {
      return undefined
    }

    const requestId = latestRequestRef.current + 1
    latestRequestRef.current = requestId
    function sendRender(imageData, preview) {
      const worker = workerRef.current
      if (!worker) {
        fallbackRenderRef.current?.(requestId, preview)
        return
      }

      try {
        const data = imageData.data.slice()
        worker.postMessage(
          {
            data: data.buffer,
            height: imageData.height,
            options: { ...optionsRef.current, preview },
            preview,
            requestId,
            width: imageData.width,
          },
          [data.buffer],
        )
      } catch (error) {
        console.error('The embroidery worker request could not be sent.', error)
        worker.terminate()
        if (workerRef.current === worker) {
          workerRef.current = null
        }
        fallbackRenderRef.current?.(requestId, preview)
      }
    }

    sendRender(resizeImageData(sourceImageData, PREVIEW_IMAGE_SIDE), true)
    const timeoutId = window.setTimeout(() => {
      if (requestId === latestRequestRef.current) {
        sendRender(sourceImageData, false)
      }
    }, 400)

    return () => {
      window.clearTimeout(timeoutId)
      latestRequestRef.current += 1
    }
  }, [
    density,
    fabricId,
    quality,
    relief,
    sourceImageData,
    storageReady,
    threadColors,
    treatWhiteAsBackground,
  ])

  useEffect(() => {
    if (step !== 'product' || status !== 'done' || !sourceImageData) return undefined

    const requestId = latestRequestRef.current
    productPendingRef.current = true
    const worker = workerRef.current
    if (!worker) {
      fallbackRenderRef.current?.(requestId, false, 'product')
      return undefined
    }

    try {
      const maxSide = window.matchMedia('(max-width: 767px)').matches
        ? MOBILE_PRODUCT_IMAGE_SIDE
        : PRODUCT_IMAGE_SIDE
      const productImage = resizeImageData(sourceImageData, maxSide)
      const data = productImage.data
      worker.postMessage({
        data: data.buffer,
        height: productImage.height,
        options: { ...optionsRef.current, transparentBackground: true },
        output: 'product',
        requestId,
        width: productImage.width,
      }, [data.buffer])
    } catch (error) {
      console.error('The product embroidery request could not be sent.', error)
      worker.terminate()
      workerRef.current = null
      fallbackRenderRef.current?.(requestId, false, 'product')
    }
    return () => { productPendingRef.current = false }
  }, [step, status, sourceImageData])

  useEffect(() => {
    let cancelled = false
    async function restoreSession() {
      try {
        const saved = await readSandboxSession()
        if (cancelled || !saved) return
        if (saved.version !== 1 || !(saved.file?.blob instanceof Blob) || typeof saved.file.name !== 'string' || typeof saved.file.type !== 'string') {
          throw new Error('The saved sandbox session is invalid.')
        }
        const file = new File([saved.file.blob], saved.file.name, { type: saved.file.type })
        const restored = await handleFileRef.current(file, saved)
        if (cancelled || !restored) return
        setProductState(restoreProductState(saved.productState))
        setStep(saved.step === 'product' ? 'product' : 'editor')
      } catch (error) {
        if (!cancelled) {
          console.error('The saved sandbox session could not be restored.', error)
          setStorageError(translateRef.current('sandbox.product.errors.restore'))
        }
      } finally {
        if (!cancelled) setStorageReady(true)
      }
    }
    void restoreSession()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!storageReady || !sourceFile || !sourceImageData || status !== 'done') return undefined
    const snapshot = {
      version: 1,
      file: { blob: sourceFile, name: sourceFile.name, type: sourceFile.type },
      options: { threadColors, threadColorsAutomatic, fabricId, density, treatWhiteAsBackground, quality, relief },
      colorReplacements,
      productState,
      step,
    }
    storageTimerRef.current = window.setTimeout(() => {
      queueStorage(() => saveSandboxSession(snapshot))
    }, 500)
    return () => window.clearTimeout(storageTimerRef.current)
  }, [storageReady, sourceFile, sourceImageData, status, threadColors, threadColorsAutomatic, fabricId, density, treatWhiteAsBackground, quality, relief, colorReplacements, productState, step])

  useEffect(
    () => () => {
      uploadRequestRef.current += 1
      colorRequestRef.current += 1
      latestRequestRef.current += 1
      window.clearTimeout(colorEditTimerRef.current)
      window.clearTimeout(storageTimerRef.current)
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
    },
    [],
  )

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    void handleFile(event.dataTransfer.files[0])
  }

  function downloadPreview() {
    const canvas = canvasRef.current
    if (!canvas || status !== 'done') {
      return
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        setErrorMessage(t('sandbox.errors.download'))
        setStatus('error')
        return
      }

      const downloadUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = 'embroidery-preview.png'
      document.body.append(link)
      link.click()
      window.setTimeout(() => {
        link.remove()
        URL.revokeObjectURL(downloadUrl)
      }, 1000)
    }, 'image/png')
  }

  const statusText =
    status === 'processing'
      ? t('sandbox.status.processing')
      : status === 'done'
        ? t(
            isColorPreviewUpdate
              ? 'sandbox.status.previewUpdated'
              : 'sandbox.status.done',
          )
        : status === 'error'
          ? errorMessage
          : ''
  const email = t('contact.info.emailValue').trim()

  if (storageReady) {
    return (
      <>
        {storageError ? <p className="px-4 pt-3 text-center text-sm text-red-800" role="alert">{storageError}</p> : null}
        <div hidden={step !== 'editor'}>
          <EmbroideryStudio
            canvasRef={canvasRef}
            clearPreview={clearPreview}
            colorReplacements={colorReplacements}
            density={density}
            editorMainRef={editorMainRef}
            errorMessage={errorMessage}
            fileInputRef={fileInputRef}
            handleDrop={handleDrop}
            handleSvgColorChange={handleSvgColorChange}
            hasMoreColors={Boolean(svgColorInfo?.hasMoreColors)}
            hasPreview={hasPreview}
            hasUneditableColors={Boolean(svgColorInfo?.hasUneditableColors)}
            isDragging={isDragging}
            isSvgFile={isSvgFile}
            language={language}
            onPersistBeforeNavigate={persistCurrentSession}
            loadSample={() => void loadSample()}
            onDensityChange={(nextDensity) => {
              beginReprocessing()
              setDensity(nextDensity)
            }}
            onDownload={downloadPreview}
            onQualityChange={(nextQuality) => {
              beginReprocessing()
              setQuality(nextQuality)
            }}
            onReliefChange={(nextRelief) => {
              beginReprocessing()
              setRelief(nextRelief)
            }}
            onThreadColorsChange={(nextCount) => {
              beginReprocessing()
              setThreadColorsAutomatic(false)
              setThreadColors(nextCount)
            }}
            onTreatWhiteAsBackgroundChange={(nextValue) => {
              beginReprocessing()
              setTreatWhiteAsBackground(nextValue)
            }}
            onTryOnGarment={() => {
              setProductArtwork(null)
              setProductError('')
              setStep('product')
            }}
            previewUrl={previewUrl}
            quality={quality}
            relief={relief}
            resetSvgColors={resetSvgColors}
            setIsDragging={setIsDragging}
            sourceFile={sourceFile}
            status={status}
            statusText={statusText}
            svgColorInfo={svgColorInfo}
            svgHasText={svgHasText}
            t={t}
            threadColors={threadColors}
            treatWhiteAsBackground={treatWhiteAsBackground}
          />
        </div>
        {step === 'product' && (productArtwork && status === 'done' ? (
          <Suspense fallback={<p className="p-6 text-center" role="status">{t('sandbox.product.loading3d')}</p>}>
            <ProductPreview
              artwork={productArtwork}
              color={selectedFabric.color}
              onPersistBeforeNavigate={persistCurrentSession}
              onBack={() => {
                setStep('editor')
                window.requestAnimationFrame(() => editorMainRef.current?.focus())
              }}
              onChange={setProductState}
              state={productState}
            />
          </Suspense>
        ) : (
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl bg-white p-6 text-center shadow">
            <p role={productError || status === 'error' ? 'alert' : 'status'}>
              {productError || (status === 'error' ? errorMessage : t('sandbox.product.processing'))}
            </p>
            <button
              className="studio-button studio-button--secondary mt-4"
              onClick={() => {
                setStep('editor')
                window.requestAnimationFrame(() => editorMainRef.current?.focus())
              }}
              type="button"
            >
              {t('sandbox.product.back')}
            </button>
          </div>
        ))}
      </>
    )
  }

  return (
    <section
      aria-labelledby="sandbox-title"
      className="px-4 py-16 sm:py-20 lg:py-24 motion-safe:animate-fade-in-up motion-reduce:animate-none"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mx-auto max-w-3xl text-center">
          <h1
            className="text-4xl font-bold tracking-tight text-text sm:text-5xl"
            id="sandbox-title"
          >
            {t('sandbox.title')}
          </h1>
          <p className="mt-4 text-lg leading-7 text-muted">
            {t('sandbox.description')}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">
            {t('sandbox.illustrationNote')}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted">{t('sandbox.privacyNote')}</p>
        </header>

        {!storageReady ? <p className="mt-6 text-center" role="status">{t('sandbox.product.restoring')}</p> : null}
        {storageError ? <p className="mt-6 text-center text-sm" role="alert">{storageError}</p> : null}
        <div className={storageReady && step === 'editor' ? 'mt-10 grid items-stretch gap-8 lg:grid-cols-2' : 'hidden'}>
          <section
            aria-labelledby="sandbox-upload-title"
            className="glass rounded-2xl p-6 sm:p-8"
          >
            <h2 className="text-xl font-bold text-text" id="sandbox-upload-title">
              {t('sandbox.upload.title')}
            </h2>
            <input
              accept=".svg,image/svg+xml,.png,image/png,.jpg,.jpeg,image/jpeg,.webp,image/webp"
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files[0])
                event.target.value = ''
              }}
              ref={fileInputRef}
              type="file"
            />
            <button
              className={`mt-4 flex min-h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-6 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                isDragging
                  ? 'border-brand bg-brand/10'
                  : 'border-border bg-surface/40 hover:border-brand'
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragEnter={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={(event) => {
                event.preventDefault()
                setIsDragging(false)
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              type="button"
            >
              <span className="font-semibold text-text">
                {isDragging
                  ? t('sandbox.upload.dropActive')
                  : t('sandbox.upload.dropPrompt')}
              </span>
              <span className="mt-2 text-sm font-semibold leading-6 text-brand">
                {t('sandbox.upload.bestResult')}
              </span>
              <span className="text-sm leading-6 text-muted">
                {t('sandbox.upload.transparentPngTip')}
              </span>
              <span className="text-xs leading-5 text-muted">
                {t('sandbox.upload.fileHint')}
              </span>
              <span className="text-xs leading-5 text-muted">
                {t('sandbox.upload.rasterQualityHint')}
              </span>
            </button>

            {previewUrl && sourceFile ? (
              <div className="mt-4 flex items-center gap-4 rounded-xl border border-border bg-surface/40 p-3">
                <img
                  alt={t('sandbox.upload.thumbnailAlt')}
                  className="size-16 rounded-lg bg-white object-contain"
                  height="64"
                  src={previewUrl}
                  width="64"
                />
                <p className="min-w-0 break-all text-sm font-medium text-text">
                  {sourceFile.name}
                </p>
              </div>
            ) : null}

            {isSvgFile && svgColorInfo ? (
              <ColorEditor
                colors={svgColorInfo.colors}
                hasMoreColors={svgColorInfo.hasMoreColors}
                hasUneditableColors={svgColorInfo.hasUneditableColors}
                onChange={handleSvgColorChange}
                onReset={resetSvgColors}
                replacements={colorReplacements}
                selectedThreadCount={threadColors}
              />
            ) : null}

            <div className="mt-6 space-y-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <label
                    className="font-semibold text-text"
                    htmlFor="sandbox-thread-colors"
                  >
                    {t('sandbox.controls.threadColors')}
                  </label>
                  <output
                    className="min-w-8 text-right font-semibold text-brand"
                    htmlFor="sandbox-thread-colors"
                  >
                    {threadColors}
                  </output>
                </div>
                <input
                  className="mt-3 w-full accent-brand"
                  id="sandbox-thread-colors"
                  max={MAX_THREAD_COLORS}
                  min="2"
                  onChange={(event) => {
                    beginReprocessing()
                    setThreadColorsAutomatic(false)
                    setThreadColors(Number(event.target.value))
                  }}
                  type="range"
                  value={threadColors}
                />
                <div
                  aria-hidden="true"
                  className="flex justify-between text-xs text-muted"
                >
                  <span>2</span>
                  <span>{MAX_THREAD_COLORS}</span>
                </div>
              </div>

              <fieldset>
                <legend className="font-semibold text-text">
                  {t('sandbox.controls.density')}
                </legend>
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface/50 p-1">
                  {['fine', 'medium', 'coarse'].map((option, index) => (
                    <label className="cursor-pointer" key={option}>
                      <input
                        checked={density === index + 1}
                        className="peer sr-only"
                        name="sandbox-density"
                        onChange={() => {
                          beginReprocessing()
                          setDensity(index + 1)
                        }}
                        type="radio"
                        value={index + 1}
                      />
                      <span className="flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-medium text-text transition-all duration-200 motion-reduce:transition-none peer-checked:bg-brand peer-checked:text-on-brand peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                        {t(`sandbox.controls.densityOptions.${option}`)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="font-semibold text-text">
                  {t('sandbox.controls.quality')}
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface/50 p-1">
                  {['simple', 'realistic'].map((option) => (
                    <label className="cursor-pointer" key={option}>
                      <input
                        checked={quality === option}
                        className="peer sr-only"
                        name="sandbox-quality"
                        onChange={() => {
                          beginReprocessing()
                          setQuality(option)
                        }}
                        type="radio"
                        value={option}
                      />
                      <span className="flex min-h-11 items-center justify-center rounded-lg px-3 text-center font-medium text-text transition-all duration-200 motion-reduce:transition-none peer-checked:bg-brand peer-checked:text-on-brand peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                        {t(`sandbox.controls.qualityOptions.${option}`)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex items-center justify-between gap-4">
                  <label
                    className="font-semibold text-text"
                    htmlFor="sandbox-relief"
                  >
                    {t('sandbox.controls.relief')}
                  </label>
                  <output
                    className="text-sm font-semibold text-brand"
                    htmlFor="sandbox-relief"
                  >
                    {relief}%
                  </output>
                </div>
                <input
                  aria-describedby={
                    quality === 'simple'
                      ? 'sandbox-relief-simple-note'
                      : undefined
                  }
                  className="mt-3 w-full accent-brand"
                  disabled={quality === 'simple'}
                  id="sandbox-relief"
                  max="100"
                  min="0"
                  onChange={(event) => {
                    beginReprocessing()
                    setRelief(Number(event.target.value))
                  }}
                  type="range"
                  value={relief}
                />
                {quality === 'simple' ? (
                  <p
                    className="mt-1 text-sm leading-6 text-muted"
                    id="sandbox-relief-simple-note"
                  >
                    {t('sandbox.controls.reliefSimpleNote')}
                  </p>
                ) : null}
              </div>

              <label
                className={`flex min-h-11 items-center gap-3 text-sm font-medium ${
                  isSvgFile ? 'text-muted' : 'text-text'
                }`}
              >
                <input
                  aria-describedby={
                    isSvgFile ? 'sandbox-svg-white-note' : undefined
                  }
                  checked={treatWhiteAsBackground}
                  className="size-4 accent-brand"
                  disabled={isSvgFile}
                  onChange={(event) => {
                    beginReprocessing()
                    setTreatWhiteAsBackground(event.target.checked)
                  }}
                  type="checkbox"
                />
                {t('sandbox.controls.whiteBackground')}
              </label>
              {isSvgFile ? (
                <p
                  className="-mt-4 text-sm leading-6 text-muted"
                  id="sandbox-svg-white-note"
                >
                  {t('sandbox.controls.svgWhiteBackgroundNote')}
                </p>
              ) : null}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-5 py-2.5 font-semibold text-on-brand shadow-sm motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:hover:shadow-lg motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                onClick={() => void loadSample()}
                type="button"
              >
                {t('sandbox.upload.sampleButton')}
              </button>
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 font-semibold text-text motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:hover:shadow-md motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                onClick={clearPreview}
                type="button"
              >
                {t('sandbox.controls.reset')}
              </button>
            </div>
          </section>

          <section
            aria-labelledby="sandbox-result-title"
            className="glass rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24 lg:self-start"
          >
            <h2 className="text-xl font-bold text-text" id="sandbox-result-title">
              {t('sandbox.result.title')}
            </h2>
            <p
              aria-live="polite"
              className={`mt-2 min-h-6 text-sm ${
                status === 'error' ? 'font-medium text-text' : 'text-muted'
              }`}
              role="status"
            >
              {statusText}
            </p>
            <div className="mt-4 flex min-h-72 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface/40 p-3 sm:min-h-96">
              <canvas
                aria-hidden={!hasPreview || status === 'error'}
                aria-label={t('sandbox.result.canvasLabel', {
                  fabric: t(`sandbox.fabrics.${fabricId}`),
                })}
                className={`h-auto max-w-full rounded-lg ${
                  hasPreview && status !== 'error' ? '' : 'hidden'
                }`}
                ref={canvasRef}
                role="img"
              />
              {!hasPreview && status !== 'processing' ? (
                <p className="max-w-sm text-center text-sm leading-6 text-muted">
                  {t('sandbox.result.empty')}
                </p>
              ) : null}
            </div>
            {isSvgFile && svgHasText ? (
              <p className="mt-3 text-sm leading-6 text-muted">
                {t('sandbox.result.svgTextNote')}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-5 py-2.5 font-semibold text-on-brand shadow-sm motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:hover:shadow-lg motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                disabled={status !== 'done'}
                onClick={downloadPreview}
                type="button"
              >
                {t('sandbox.controls.download')}
              </button>
              <button
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 font-semibold text-text motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                disabled={status !== 'done'}
                onClick={() => {
                  setProductArtwork(null)
                  setProductError('')
                  setStep('product')
                }}
                type="button"
              >
                {t('sandbox.product.next')}
              </button>
              {status === 'done' ? (
                <Link
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 py-2.5 font-semibold text-text motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:hover:shadow-md motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  to={`/${language}/contact`}
                >
                  {t('sandbox.quoteButton')}
                </Link>
              ) : null}
            </div>

            {status === 'done' ? (
              <p className="mt-4 text-sm leading-6 text-muted">
                {t('sandbox.emailNoteBefore')}{' '}
                <a
                  className="font-semibold text-brand underline underline-offset-2"
                  href={`mailto:${email}`}
                >
                  {email}
                </a>
                {t('sandbox.emailNoteAfter')}
              </p>
            ) : null}
          </section>
        </div>

      </div>
    </section>
  )
}

export default Sandbox
