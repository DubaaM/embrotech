import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { sandboxProducts } from '../../data/sandboxProducts'
import { DEFAULT_GARMENT_COLOR, GARMENT_COLORS, GARMENT_VIEWER_SETTINGS, isValidGarmentColor } from '../../data/garmentViewerConfig.js'
import { clampPlacement, getInitialPlacement, getSizeLimits } from '../../utils/productPlacement'
import ColorPicker from './ColorPicker.jsx'
import FullscreenButton from './FullscreenButton.jsx'
import GarmentViewer from './GarmentViewer'
import SegmentedControl from './SegmentedControl.jsx'
import StudioButton from './StudioButton.jsx'
import LanguageSwitcher from '../LanguageSwitcher.jsx'
import { StudioHomeLink, StudioStepper, StudioThemeToggle } from './StudioNavigation.jsx'
import ViewerToolbar from './ViewerToolbar.jsx'

function Icon({ name, className = 'size-4' }) {
  const paths = {
    arrowLeft: <path d="m15 18-6-6 6-6" />,
    arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    download: <><path d="M12 3v11m-4-4 4 4 4-4" /><path d="M5 17v3h14v-3" /></>,
    lock: <><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    move: <><path d="M12 3v18m-3-3 3 3 3-3M12 3 9 6m3-3 3 3M3 12h18m-3-3 3 3-3 3M3 12l3-3m-3 3 3 3" /></>,
    up: <path d="m7 14 5-5 5 5" />,
    down: <path d="m7 10 5 5 5-5" />,
    left: <path d="m14 7-5 5 5 5" />,
    right: <path d="m10 7 5 5-5 5" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
  }
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      {paths[name]}
    </svg>
  )
}

function TopBar({
  onBack,
  onDownload,
  onPersistBeforeNavigate,
  downloadDisabled,
  t,
}) {
  return (
    <header className="garment-studio__topbar">
      <div className="garment-studio__topbar-inner">
        <div className="garment-studio__topbar-leading">
          <StudioHomeLink onNavigate={onPersistBeforeNavigate} />
          <button className="garment-studio__back" onClick={onBack} type="button">
            <Icon name="arrowLeft" className="size-4" />
            {t('sandbox.product.studio.back')}
          </button>
          <span aria-hidden="true" className="garment-studio__divider" />
          <div className="garment-studio__title-group">
            <h1 className="garment-studio__title" id="product-preview-title">
              {t('sandbox.product.studio.title')}
            </h1>
            <span className="garment-studio__eyebrow">{t('sandbox.product.studio.eyebrow')}</span>
          </div>
        </div>
        <StudioStepper activeStep="garment" canContinue onStepChange={(step) => {
          if (step === 'editor') onBack()
        }} />
        <div className="garment-studio__topbar-actions">
          <StudioThemeToggle />
          <LanguageSwitcher onBeforeNavigate={onPersistBeforeNavigate} studio />
          <span className="garment-studio__saved">
            <span aria-hidden="true" className="garment-studio__saved-dot" />
            <span className="garment-studio__saved-text">{t('sandbox.product.studio.saved')}</span>
          </span>
          <StudioButton
            className="garment-studio__download"
            disabled={downloadDisabled}
            icon={<Icon name="download" className="size-4" />}
            onClick={onDownload}
          >
            {t('sandbox.product.studio.download')}
          </StudioButton>
        </div>
      </div>
    </header>
  )
}

function StageCard({
  artwork,
  autoRotate,
  color,
  fullscreenButtonRef,
  isFullscreen,
  onCloseFullscreen,
  onMove,
  onProjectionError,
  onReady,
  onRotateLeft,
  onRotateRight,
  onToggleAutoRotate,
  onToggleFullscreen,
  onZoomChange,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onChangeColor,
  placement,
  productId,
  projectionError,
  status,
  t,
  value,
  viewerRef,
  zoomPercent,
  viewerHostRef,
}) {
  return (
    <section
      aria-label={isFullscreen ? t('sandbox.product.preview3d') : undefined}
      aria-modal={isFullscreen ? 'true' : undefined}
      className={`garment-studio__stage ${isFullscreen ? 'garment-studio__fullscreen' : ''}`}
      ref={viewerHostRef}
      role={isFullscreen ? 'dialog' : undefined}
      tabIndex={isFullscreen ? -1 : undefined}
    >
      <div className="garment-studio__stage-header">
        <div>
          <h2 className="garment-studio__stage-title">{t('sandbox.product.studio.stageTitle')}</h2>
          <p className="garment-studio__stage-subtitle">
            {t('sandbox.product.studio.stageSubtitle', { product: t(`sandbox.product.products.${productId}`) })}
          </p>
        </div>
        <div className="garment-studio__stage-actions">
          {productId === 'tshirt' ? <SegmentedControl
            ariaLabel={t('sandbox.product.studio.viewLabel')}
            className="garment-studio__view-switch"
            onChange={(view) => onMove({ view })}
            options={[
              { label: t('sandbox.product.studio.front'), value: 'front' },
              { label: t('sandbox.product.studio.backView'), value: 'back' },
            ]}
            value={placement.view}
          /> : null}
          <FullscreenButton
            buttonRef={fullscreenButtonRef}
            isFullscreen={isFullscreen}
            onClick={onToggleFullscreen}
          />
          {isFullscreen ? (
            <button
              aria-label={t('sandbox.product.viewer.close')}
              className="garment-studio__icon-button"
              onClick={onCloseFullscreen}
              title={t('sandbox.product.viewer.close')}
              type="button"
            >
              <Icon name="close" />
            </button>
          ) : null}
        </div>
      </div>
      <div className="garment-studio__stage-art">
        <GarmentViewer
          artwork={artwork}
          key={productId}
          className="garment-studio__viewer"
          color={color}
          label={t('sandbox.product.previewLabel', {
            product: t(`sandbox.product.products.${productId}`),
            view: t(`sandbox.product.views.${placement.view}`),
          })}
          onError={() => onReady('error')}
          onMove={onMove}
          onProjectionError={onProjectionError}
          onReady={() => onReady('ready')}
          onZoomChange={onZoomChange}
          placement={placement}
          productId={productId}
          value={value}
          viewerRef={viewerRef}
        />
        {status === 'loading' ? <p className="garment-studio__viewer-status" role="status">{t('sandbox.product.loading3d')}</p> : null}
        {status === 'error' ? <p className="garment-studio__viewer-status" role="alert">{t('sandbox.product.errors.viewer')}</p> : null}
        {projectionError ? <p className="garment-studio__viewer-status" role="alert">{t('sandbox.product.errors.projection')}</p> : null}
      </div>
      <div className="garment-studio__stage-footer">
        <div className="garment-studio__drag-hints">
          <span className="garment-studio__drag-pill">
            <Icon name="move" className="size-3.5" />
            {t('sandbox.product.studio.dragLogo')}
          </span>
          <span>{t('sandbox.product.studio.dragGarment')}</span>
        </div>
        <div className="garment-studio__zoom-hint">{t('sandbox.product.studio.zoomHint')}</div>
      </div>
      <div className="garment-studio__toolbar-wrap">
        <ViewerToolbar
          autoRotate={autoRotate}
          onReset={onResetCamera}
          onRotateLeft={onRotateLeft}
          onRotateRight={onRotateRight}
          onToggleAutoRotate={onToggleAutoRotate}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          viewerStatus={status}
          zoomPercent={zoomPercent}
        />
      </div>
      {isFullscreen ? (
        <div className="garment-studio__fullscreen-swatches">
          <ColorPicker onChange={onChangeColor} value={color} />
        </div>
      ) : null}
    </section>
  )
}

function PositionPad({ onMove, t }) {
  const controls = [
    { direction: 'up', className: 'col-start-2 row-start-1', x: 0, y: -2 },
    { direction: 'left', className: 'col-start-1 row-start-2', x: -2, y: 0 },
    { direction: 'right', className: 'col-start-3 row-start-2', x: 2, y: 0 },
    { direction: 'down', className: 'col-start-2 row-start-3', x: 0, y: 2 },
  ]

  return (
    <div aria-label={t('sandbox.product.moveLabel')} className="garment-studio__position-pad" role="group">
      {controls.map(({ direction, className, x, y }) => (
        <button
          aria-label={t(`sandbox.product.move.${direction}`)}
          className={`garment-studio__position-button ${className}`}
          key={direction}
          onClick={() => onMove(x, y)}
          type="button"
        >
          <Icon name={direction} className="size-3.5" />
        </button>
      ))}
      <span aria-hidden="true" className="garment-studio__position-center col-start-2 row-start-2" />
    </div>
  )
}

function SettingsPanel({
  color,
  limits,
  onChangeColor,
  onMove,
  onReplace,
  onPlacementChange,
  onProductChange,
  onResetPosition,
  onSizeChange,
  placementId,
  product,
  productId,
  size,
  t,
  value,
}) {
  return (
    <aside aria-labelledby="garment-settings-title" className="garment-studio__settings">
      <h2 className="garment-studio__settings-title" id="garment-settings-title">
        {t('sandbox.product.studio.settingsTitle')}
      </h2>
      <section className="garment-studio__settings-section">
        <div className="garment-studio__section-heading">{t('sandbox.product.productLabel')}</div>
        <SegmentedControl
          ariaLabel={t('sandbox.product.productLabel')}
          onChange={onProductChange}
          options={['tshirt', 'cap'].map((id) => ({ label: t(`sandbox.product.products.${id}`), value: id }))}
          value={productId}
        />
      </section>
      <section className="garment-studio__settings-section">
        <div className="garment-studio__section-heading">
          <span>{t('sandbox.product.studio.garmentColor')}</span>
          <span className="garment-studio__section-value">{color.name}</span>
        </div>
        <ColorPicker onChange={onChangeColor} value={color.hex} />
      </section>
      <section className="garment-studio__settings-section">
        <div className="garment-studio__section-heading">
          <span>{t('sandbox.product.studio.yourLogo')}</span>
          <button className="garment-studio__replace" onClick={onReplace} type="button">
            {t('sandbox.product.studio.replace')}
          </button>
        </div>
        <div className="garment-studio__logo-row">
          <div className="garment-studio__logo-thumbnail">
            <img alt={t('sandbox.product.studio.logoAlt')} src={product.artworkUrl} />
          </div>
          <div className="garment-studio__logo-copy">
            <div className="garment-studio__logo-title">{t('sandbox.product.studio.uploadedLogo')}</div>
            <div className="garment-studio__logo-status">{t('sandbox.product.studio.ready')}</div>
          </div>
          <Icon name="check" className="garment-studio__logo-check size-4" />
        </div>
      </section>
      <section className="garment-studio__settings-section">
        <label className="garment-studio__section-heading" htmlFor="sandbox-placement">
          {t('sandbox.product.placementLabel')}
        </label>
        <div className="garment-studio__select-wrap">
          <select
            className="garment-studio__select"
            id="sandbox-placement"
            onChange={(event) => onPlacementChange(event.target.value)}
            value={placementId}
          >
            {Object.keys(product.placements).map((id) => (
              <option key={id} value={id}>{t(`sandbox.product.placements.${id}`)}</option>
            ))}
          </select>
          <svg aria-hidden="true" className="garment-studio__select-chevron" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
            <path d="m7 10 5 5 5-5" />
          </svg>
        </div>
      </section>
      <section className="garment-studio__settings-section">
        <div className="garment-studio__width-row">
          <label className="garment-studio__section-heading mb-0" htmlFor="sandbox-logo-size">
            {t('sandbox.product.studio.logoWidth')}
          </label>
          <div className="garment-studio__width-field">
            <input
              aria-label={t('sandbox.product.studio.logoWidth')}
              className="garment-studio__width-input"
              id="sandbox-logo-size"
              max={limits.max}
              min={limits.min}
              onChange={(event) => onSizeChange(Number(event.target.value))}
              step="0.01"
              type="number"
              value={size.toFixed(1)}
            />
            <span className="garment-studio__width-unit">
              {t('sandbox.product.studio.centimeters')}
            </span>
          </div>
        </div>
        <input
          aria-label={t('sandbox.product.studio.logoWidth')}
          className="studio-range garment-studio__width-control"
          max={limits.max}
          min={limits.min}
          onChange={(event) => onSizeChange(Number(event.target.value))}
          step="0.01"
          style={{ '--range-progress': `${limits.max === limits.min ? 100 : ((value.size - limits.min) / (limits.max - limits.min)) * 100}%` }}
          type="range"
          value={value.size}
        />
        <div aria-hidden="true" className="garment-studio__width-limits">
          <span>{limits.min.toFixed(1)} {t('sandbox.product.studio.centimeters')}</span>
          <span>{limits.max.toFixed(1)} {t('sandbox.product.studio.centimeters')}</span>
        </div>
      </section>
      <section className="garment-studio__settings-section">
        <div className="garment-studio__section-heading">
          <span>{t('sandbox.product.studio.fineTune')}</span>
          <button className="garment-studio__reset-position" onClick={onResetPosition} type="button">
            {t('sandbox.product.studio.reset')}
          </button>
        </div>
        <div className="garment-studio__position-tools">
          <p className="garment-studio__position-hint">{t('sandbox.product.studio.positionHint')}</p>
          <PositionPad onMove={onMove} t={t} />
        </div>
      </section>
    </aside>
  )
}

function GarmentStudioFooter({ productId, t }) {
  return (
    <footer className="garment-studio__footer">
      <span className="garment-studio__private-note">
        <Icon name="lock" className="size-3.5" />
        {t('sandbox.product.studio.private')}
      </span>
      <span className="garment-studio__illustration-note">
        {t('sandbox.product.studio.illustration')}
      </span>
      {productId === 'cap' ? (
        <span className="garment-studio__attribution">
          {t('sandbox.product.studio.capAttribution')}{' '}
          <a href="https://sketchfab.com/3d-models/baseball-cap-1c1d34d73fd94e6b9e8f82b1eb7194a0">Baseball Cap</a>
          {' · '}<a href="https://sketchfab.com/vanart">Scott VanArsdale</a>
          {' · '}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          {' · '}{t('sandbox.product.studio.capAttributionChanges')}
        </span>
      ) : null}
    </footer>
  )
}

function ProductPreview({
  artwork,
  color,
  onBack,
  onChange,
  onPersistBeforeNavigate,
  state,
}) {
  const { t } = useTranslation()
  const viewerRef = useRef(null)
  const viewerHostRef = useRef(null)
  const fullscreenButtonRef = useRef(null)
  const mainRef = useRef(null)
  const [viewerStatus, setViewerStatus] = useState('loading')
  const [projectionError, setProjectionError] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false)
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false)
  const [autoRotate, setAutoRotate] = useState(GARMENT_VIEWER_SETTINGS.autoRotateByDefault)
  const [zoomPercent, setZoomPercent] = useState(100)
  const productId = Object.hasOwn(sandboxProducts, state.product) ? state.product : 'tshirt'
  const product = sandboxProducts[productId]
  const placementId = product.placements[state.placement] ? state.placement : Object.keys(product.placements)[0]
  const placement = product.placements[placementId]
  const key = `${productId}:${placementId}`
  const value = clampPlacement(
    product,
    placement,
    state.adjustments[key] || getInitialPlacement(product, placement, artwork.aspectRatio),
    artwork.aspectRatio,
  )
  const limits = getSizeLimits(product, placement, artwork.aspectRatio)
  const garmentColorHex = isValidGarmentColor(state.garmentColor)
    ? state.garmentColor
    : isValidGarmentColor(color) ? color : DEFAULT_GARMENT_COLOR
  const selectedColor = GARMENT_COLORS.find(({ hex }) => hex.toLowerCase() === garmentColorHex.toLowerCase())
  const garmentColorName = selectedColor
    ? t(`sandbox.product.viewer.colors.${selectedColor.id}`)
    : t('sandbox.product.studio.customColorName')
  const isFullscreen = isNativeFullscreen || isPseudoFullscreen

  useEffect(() => { mainRef.current?.focus() }, [])

  useEffect(() => {
    function syncFullscreenState() {
      setIsNativeFullscreen(document.fullscreenElement === viewerHostRef.current)
      viewerRef.current?.resize()
    }

    document.addEventListener('fullscreenchange', syncFullscreenState)
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState)
  }, [])

  useEffect(() => {
    if (!isPseudoFullscreen) return undefined
    const previousOverflow = document.body.style.overflow
    const fullscreenButton = fullscreenButtonRef.current
    document.body.style.overflow = 'hidden'
    const focusFrame = window.requestAnimationFrame(() => fullscreenButton?.focus())

    function handlePseudoKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsPseudoFullscreen(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusable = viewerHostRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handlePseudoKeyDown)
    return () => {
      window.cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', handlePseudoKeyDown)
      document.body.style.overflow = previousOverflow
      window.requestAnimationFrame(() => fullscreenButton?.focus())
    }
  }, [isPseudoFullscreen])

  useEffect(() => {
    viewerRef.current?.setAutoRotate(autoRotate)
  }, [autoRotate, viewerStatus])

  function updateValue(next) {
    onChange({
      ...state,
      adjustments: {
        ...state.adjustments,
        [key]: clampPlacement(product, placement, { ...value, ...next }, artwork.aspectRatio),
      },
    })
  }

  function updateGarmentColor(nextColor) {
    onChange({ ...state, garmentColor: nextColor })
  }

  function updateProduct(nextProduct) {
    if (nextProduct === productId) return
    setViewerStatus('loading')
    setProjectionError(false)
    setZoomPercent(100)
    onChange({
      ...state,
      product: nextProduct,
      placement: Object.keys(sandboxProducts[nextProduct].placements)[0],
    })
  }

  function updateView(view) {
    if (view === placement.view) return
    const nextPlacement = Object.entries(product.placements).find(([, candidate]) => candidate.view === view)
    if (nextPlacement) onChange({ ...state, placement: nextPlacement[0] })
  }

  function movePosition(x, y) {
    updateValue({ x: value.x + x, y: value.y + y })
  }

  function resetPosition() {
    const initial = getInitialPlacement(product, placement, artwork.aspectRatio)
    updateValue({ x: initial.x, y: initial.y })
  }

  async function toggleFullscreen() {
    const viewerHost = viewerHostRef.current
    if (isFullscreen) {
      if (document.fullscreenElement === viewerHost && document.exitFullscreen) {
        try {
          await document.exitFullscreen()
        } catch (error) {
          console.error('The garment viewer could not exit fullscreen.', error)
        }
      }
      setIsPseudoFullscreen(false)
      return
    }

    if (typeof viewerHost?.requestFullscreen === 'function' && typeof document.exitFullscreen === 'function') {
      try {
        await viewerHost.requestFullscreen()
        return
      } catch (error) {
        console.error('Native fullscreen is unavailable for the garment viewer; using the page overlay instead.', error)
      }
    }
    setIsPseudoFullscreen(true)
  }

  async function closeViewer() {
    if (document.fullscreenElement === viewerHostRef.current && document.exitFullscreen) {
      try {
        await document.exitFullscreen()
      } catch (error) {
        console.error('The garment viewer could not exit fullscreen.', error)
      }
    }
    setIsPseudoFullscreen(false)
  }

  async function backToEditor() {
    await closeViewer()
    onBack()
  }

  async function downloadProduct() {
    setDownloadError('')
    try {
      const blob = await viewerRef.current.download()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'embroidery-product-preview.png'
      document.body.append(link)
      link.click()
      window.setTimeout(() => {
        link.remove()
        URL.revokeObjectURL(url)
      }, 1000)
    } catch (error) {
      console.error('The product preview could not be downloaded.', error)
      setDownloadError(t('sandbox.product.errors.download'))
    }
  }

  return (
    <section aria-labelledby="product-preview-title" className="garment-studio">
      <TopBar
        downloadDisabled={viewerStatus !== 'ready' || projectionError}
        onBack={() => void backToEditor()}
        onDownload={() => void downloadProduct()}
        onPersistBeforeNavigate={onPersistBeforeNavigate}
        t={t}
      />
      <main className="garment-studio__body" ref={mainRef} tabIndex="-1">
        <div className="garment-studio__grid">
          <StageCard
            artwork={artwork}
            autoRotate={autoRotate}
            color={garmentColorHex}
            fullscreenButtonRef={fullscreenButtonRef}
            isFullscreen={isFullscreen}
            onChangeColor={updateGarmentColor}
            onCloseFullscreen={() => void closeViewer()}
            onMove={(change) => {
              if (change?.view) updateView(change.view)
              else updateValue(change)
            }}
            onProjectionError={setProjectionError}
            onReady={setViewerStatus}
            onResetCamera={() => viewerRef.current?.resetCamera()}
            onRotateLeft={() => viewerRef.current?.rotate(-1)}
            onRotateRight={() => viewerRef.current?.rotate(1)}
            onToggleAutoRotate={() => setAutoRotate((current) => !current)}
            onToggleFullscreen={() => void toggleFullscreen()}
            onZoomChange={setZoomPercent}
            onZoomIn={() => viewerRef.current?.zoom(1)}
            onZoomOut={() => viewerRef.current?.zoom(-1)}
            placement={placement}
            productId={productId}
            projectionError={projectionError}
            status={viewerStatus}
            t={t}
            value={value}
            viewerHostRef={viewerHostRef}
            viewerRef={viewerRef}
            zoomPercent={zoomPercent}
          />
          <SettingsPanel
            color={{ hex: garmentColorHex, name: garmentColorName }}
            limits={limits}
            onChangeColor={updateGarmentColor}
            onMove={movePosition}
            onPlacementChange={(nextPlacement) => onChange({ ...state, placement: nextPlacement })}
            onProductChange={updateProduct}
            onReplace={() => void backToEditor()}
            onResetPosition={resetPosition}
            onSizeChange={(size) => updateValue({ size })}
            placementId={placementId}
            product={{
              ...product,
              artworkUrl: artwork.url,
            }}
            productId={productId}
            size={value.size}
            t={t}
            value={value}
          />
        </div>
        {downloadError ? <p className="mt-3 text-sm text-red-700" role="alert">{downloadError}</p> : null}
        <GarmentStudioFooter productId={productId} t={t} />
      </main>
    </section>
  )
}

export default ProductPreview
