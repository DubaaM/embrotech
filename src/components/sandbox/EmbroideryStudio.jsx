import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MAX_THREAD_COLORS } from '../../data/threadColors.js'
import LanguageSwitcher from '../LanguageSwitcher.jsx'
import ColorEditor from './ColorEditor.jsx'
import SegmentedControl from './SegmentedControl.jsx'
import StudioButton from './StudioButton.jsx'
import { StudioHomeLink, StudioStepper, StudioThemeToggle } from './StudioNavigation.jsx'
import './EmbroideryStudio.css'
import './GarmentStudio.css'

function StudioIcon({ name, className = 'size-4' }) {
  const paths = {
    arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    download: <><path d="M12 3v11m-4-4 4 4 4-4" /><path d="M5 17v3h14v-3" /></>,
    expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
    fit: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
    lock: <><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    minus: <path d="M5 12h14" />,
    plus: <path d="M12 5v14m-7-7h14" />,
    refresh: <><path d="M20 11a8 8 0 0 0-14.9-4L3 10m0-6v6h6" /><path d="M4 13a8 8 0 0 0 14.9 4L21 14m0 6v-6h-6" /></>,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M5 14v5h14v-5" /></>,
  }
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      {paths[name]}
    </svg>
  )
}

function ArtworkDropzone({
  fileInputRef,
  handleDrop,
  isDragging,
  onDragStateChange,
  onLoadSample,
  previewUrl,
  sourceFile,
  t,
}) {
  function openFilePicker() {
    fileInputRef.current?.click()
  }

  return (
    <section className="embroidery-studio__section">
      <div className="embroidery-studio__section-heading">
        <span>{t('sandbox.studio.artwork')}</span>
        <button className="embroidery-studio__link" onClick={onLoadSample} type="button">
          {t('sandbox.studio.useSample')}
        </button>
      </div>
      <input
        accept=".svg,image/svg+xml,.png,image/png,.jpg,.jpeg,image/jpeg,.webp,image/webp"
        className="hidden"
        onChange={(event) => {
          void handleDrop({ preventDefault() {}, dataTransfer: { files: event.target.files } })
          event.target.value = ''
        }}
        ref={fileInputRef}
        type="file"
      />
      <button
        aria-label={t('sandbox.studio.dropzone')}
        className={`embroidery-studio__dropzone ${isDragging ? 'embroidery-studio__dropzone--active' : ''}`}
        onClick={openFilePicker}
        onDragEnter={(event) => {
          event.preventDefault()
          onDragStateChange(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          onDragStateChange(false)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        type="button"
      >
        <span className="embroidery-studio__dropzone-main">
          <StudioIcon className="embroidery-studio__dropzone-icon size-4" name="upload" />
          {isDragging ? t('sandbox.upload.dropActive') : t('sandbox.studio.dropzone')}
        </span>
        <span className="embroidery-studio__dropzone-help">{t('sandbox.studio.uploadHelp')}</span>
        <span className="embroidery-studio__dropzone-help">{t('sandbox.studio.fileHelp')}</span>
      </button>
      {previewUrl && sourceFile ? (
        <div className="embroidery-studio__file">
          <span className="embroidery-studio__file-thumb">
            <img alt={t('sandbox.upload.thumbnailAlt')} src={previewUrl} />
          </span>
          <span className="embroidery-studio__file-name" title={sourceFile.name}>{sourceFile.name}</span>
          <button
            aria-label={t('sandbox.studio.replaceArtwork')}
            className="embroidery-studio__file-replace"
            onClick={openFilePicker}
            title={t('sandbox.studio.replaceArtwork')}
            type="button"
          >
            <StudioIcon name="refresh" className="size-3.5" />
          </button>
        </div>
      ) : null}
    </section>
  )
}

function ThreadColorSection({
  colors,
  hasMoreColors,
  hasUneditableColors,
  onChange,
  onReset,
  onThreadColorsChange,
  replacements,
  threadColors,
  t,
}) {
  return (
    <section className="embroidery-studio__section">
      <div className="embroidery-studio__section-heading">
        <span>{t('sandbox.controls.threadColors')}</span>
        <div aria-label={t('sandbox.controls.threadColors')} className="embroidery-studio__count-stepper">
          <button
            aria-label={t('sandbox.studio.decreaseColors')}
            disabled={threadColors <= 2}
            onClick={() => onThreadColorsChange(threadColors - 1)}
            type="button"
          >
            <StudioIcon name="minus" className="size-3.5" />
          </button>
          <output className="embroidery-studio__count-value">{threadColors}</output>
          <button
            aria-label={t('sandbox.studio.increaseColors')}
            disabled={threadColors >= MAX_THREAD_COLORS}
            onClick={() => onThreadColorsChange(threadColors + 1)}
            type="button"
          >
            <StudioIcon name="plus" className="size-3.5" />
          </button>
        </div>
      </div>
      <ColorEditor
        colors={colors}
        hasMoreColors={hasMoreColors}
        hasUneditableColors={hasUneditableColors}
        onChange={onChange}
        onReset={onReset}
        replacements={replacements}
        selectedThreadCount={threadColors}
      />
    </section>
  )
}

function StudioHeader({
  canContinue,
  onContinue,
  onDownload,
  onPersistBeforeNavigate,
  status,
  t,
}) {
  return (
    <header className="embroidery-studio__topbar">
      <div className="embroidery-studio__topbar-inner">
        <div className="embroidery-studio__brand">
          <StudioHomeLink onNavigate={onPersistBeforeNavigate} />
          <h1 className="embroidery-studio__title" id="embroidery-studio-title">
            {t('sandbox.studio.title')}
          </h1>
          <span className="embroidery-studio__eyebrow">{t('sandbox.studio.eyebrow')}</span>
        </div>
        <StudioStepper
          activeStep="embroidery"
          canContinue={canContinue}
          onStepChange={(step) => {
            if (step === 'product') onContinue()
          }}
        />
        <div className="embroidery-studio__topbar-actions">
          <StudioThemeToggle />
          <LanguageSwitcher onBeforeNavigate={onPersistBeforeNavigate} studio />
          <StudioButton
            aria-label={t('sandbox.controls.download')}
            disabled={status !== 'done'}
            icon={<StudioIcon name="download" />}
            onClick={onDownload}
            variant="secondary"
          >
            {t('sandbox.controls.download')}
          </StudioButton>
          <StudioButton
            aria-label={t('sandbox.studio.tryOnGarment')}
            compactLabel={t('sandbox.studio.tryOnShort')}
            disabled={!canContinue}
            onClick={onContinue}
            trailingIcon={<StudioIcon name="arrowRight" />}
          >
            {t('sandbox.studio.tryOnGarment')}
          </StudioButton>
        </div>
      </div>
    </header>
  )
}

function PreviewToolbar({ onFit, onZoomChange, status, t, zoom }) {
  const disabled = status !== 'done'
  return (
    <div aria-label={t('sandbox.studio.zoomControls')} className="embroidery-studio__toolbar" role="group">
      <button
        aria-label={t('sandbox.product.zoomOut')}
        className="embroidery-studio__toolbar-button"
        disabled={disabled || zoom <= 50}
        onClick={() => onZoomChange(Math.max(50, zoom - 10))}
        type="button"
      >
        <StudioIcon name="minus" />
      </button>
      <output aria-label={t('sandbox.studio.zoomLevel')} className="embroidery-studio__zoom-value">
        {zoom}%
      </output>
      <button
        aria-label={t('sandbox.product.zoomIn')}
        className="embroidery-studio__toolbar-button"
        disabled={disabled || zoom >= 200}
        onClick={() => onZoomChange(Math.min(200, zoom + 10))}
        type="button"
      >
        <StudioIcon name="plus" />
      </button>
      <span aria-hidden="true" className="embroidery-studio__toolbar-divider" />
      <button
        aria-label={t('sandbox.studio.fitPreview')}
        className="embroidery-studio__toolbar-button"
        disabled={disabled}
        onClick={onFit}
        title={t('sandbox.studio.fitPreview')}
        type="button"
      >
        <StudioIcon name="fit" />
        <span>{t('sandbox.studio.fit')}</span>
      </button>
    </div>
  )
}

function PreviewStage({
  canvasRef,
  density,
  errorMessage,
  hasPreview,
  fullscreenButtonRef,
  isFullscreen,
  onFit,
  onToggleFullscreen,
  onZoomChange,
  quality,
  relief,
  status,
  statusText,
  stageRef,
  t,
  zoom,
}) {
  const statusLabel = status === 'done'
    ? t('sandbox.studio.previewReady')
    : status === 'processing'
      ? t('sandbox.studio.previewProcessing')
      : status === 'error'
        ? t('sandbox.studio.previewError')
        : t('sandbox.studio.previewWaiting')

  return (
    <section
      aria-modal={isFullscreen ? 'true' : undefined}
      className={`embroidery-studio__stage ${isFullscreen ? 'embroidery-studio__fullscreen' : ''}`}
      ref={stageRef}
      role={isFullscreen ? 'dialog' : undefined}
      tabIndex={isFullscreen ? -1 : undefined}
    >
      <div className="embroidery-studio__stage-header">
        <div>
          <h2 className="embroidery-studio__stage-title">{t('sandbox.studio.stageTitle')}</h2>
          <p className="embroidery-studio__stage-subtitle">{t('sandbox.studio.stageSubtitle')}</p>
        </div>
        <div className="embroidery-studio__stage-actions">
          <span
            aria-live="polite"
            className={`embroidery-studio__status ${status === 'done' ? 'embroidery-studio__status--ready' : ''}`}
            role="status"
          >
            {status === 'done' ? <StudioIcon name="check" className="size-3" /> : null}
            {statusLabel}
          </span>
          <button
            aria-label={t(isFullscreen ? 'sandbox.product.viewer.exitFullscreen' : 'sandbox.product.viewer.fullscreen')}
            className="studio-icon-button"
            onClick={onToggleFullscreen}
            ref={fullscreenButtonRef}
            title={t(isFullscreen ? 'sandbox.product.viewer.exitFullscreen' : 'sandbox.product.viewer.fullscreen')}
            type="button"
          >
            <StudioIcon name="expand" className="size-4" />
          </button>
        </div>
      </div>
      <div className="embroidery-studio__preview-space">
        <div className="embroidery-studio__fabric">
          <canvas
            aria-hidden={!hasPreview || status === 'error'}
            aria-label={t('sandbox.result.canvasLabel', { fabric: t('sandbox.fabrics.cream') })}
            className={`embroidery-studio__canvas ${hasPreview && status !== 'error' ? '' : 'hidden'}`}
            ref={canvasRef}
            role="img"
            style={{ transform: `scale(${zoom / 100})` }}
          />
          {!hasPreview || status === 'error' ? (
            <p className="embroidery-studio__empty">
              {statusText || t('sandbox.result.empty')}
            </p>
          ) : null}
        </div>
      </div>
      {errorMessage ? <p className="embroidery-studio__error" role="alert">{errorMessage}</p> : null}
      <div className="embroidery-studio__stage-meta">
        <div className="embroidery-studio__stage-meta-label">
          {t(`sandbox.studio.qualityPreview.${quality}`)}
        </div>
        <div className="embroidery-studio__stage-meta-value">
          {t('sandbox.studio.densityValue', {
            density: t(`sandbox.controls.densityOptions.${['fine', 'medium', 'coarse'][density - 1]}`),
          })}
          {' · '}
          {t('sandbox.studio.reliefValue', { value: relief })}
        </div>
      </div>
      <div className="embroidery-studio__zoom-hint">{t('sandbox.studio.zoomHint')}</div>
      <div className="embroidery-studio__preview-note">{t('sandbox.studio.previewNote')}</div>
      <PreviewToolbar
        onFit={onFit}
        onZoomChange={onZoomChange}
        status={status}
        t={t}
        zoom={zoom}
      />
    </section>
  )
}

function EmbroideryStudio({
  canvasRef,
  clearPreview,
  colorReplacements,
  density,
  errorMessage,
  fileInputRef,
  handleDrop,
  handleSvgColorChange,
  hasMoreColors,
  hasPreview,
  hasUneditableColors,
  isDragging,
  isSvgFile,
  loadSample,
  onDensityChange,
  onQualityChange,
  onReliefChange,
  onThreadColorsChange,
  onTreatWhiteAsBackgroundChange,
  onTryOnGarment,
  onPersistBeforeNavigate,
  editorMainRef,
  previewUrl,
  quality,
  relief,
  resetSvgColors,
  setIsDragging,
  sourceFile,
  status,
  statusText,
  t,
  threadColors,
  treatWhiteAsBackground,
  svgColorInfo,
  svgHasText,
  language,
  onDownload,
}) {
  const stageRef = useRef(null)
  const fullscreenButtonRef = useRef(null)
  const [zoom, setZoom] = useState(100)
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false)
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false)
  const isFullscreen = isNativeFullscreen || isPseudoFullscreen
  const canContinue = status === 'done'
  const email = t('contact.info.emailValue').trim()

  useEffect(() => {
    function syncFullscreenState() {
      setIsNativeFullscreen(document.fullscreenElement === stageRef.current)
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

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsPseudoFullscreen(false)
        return
      }
      if (event.key !== 'Tab') return
      const focusable = stageRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')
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

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      window.requestAnimationFrame(() => fullscreenButton?.focus())
    }
  }, [isPseudoFullscreen])

  async function toggleFullscreen() {
    const stage = stageRef.current
    if (isFullscreen) {
      if (document.fullscreenElement === stage && document.exitFullscreen) {
        try {
          await document.exitFullscreen()
        } catch (error) {
          console.error('The embroidery preview could not exit fullscreen.', error)
        }
      }
      setIsPseudoFullscreen(false)
      return
    }

    if (typeof stage?.requestFullscreen === 'function' && typeof document.exitFullscreen === 'function') {
      try {
        await stage.requestFullscreen()
        return
      } catch (error) {
        console.error('Native fullscreen is unavailable for the embroidery preview; using the page overlay instead.', error)
      }
    }
    setIsPseudoFullscreen(true)
  }

  return (
    <section aria-labelledby="embroidery-studio-title" className="embroidery-studio">
      <StudioHeader
        canContinue={canContinue}
        onContinue={onTryOnGarment}
        onDownload={onDownload}
        onPersistBeforeNavigate={onPersistBeforeNavigate}
        status={status}
        t={t}
      />
      <main className="embroidery-studio__body" ref={editorMainRef} tabIndex="-1">
        <div className="embroidery-studio__grid">
          <PreviewStage
            canvasRef={canvasRef}
            density={density}
            errorMessage={errorMessage}
            fullscreenButtonRef={fullscreenButtonRef}
            hasPreview={hasPreview}
            isFullscreen={isFullscreen}
            onFit={() => setZoom(100)}
            onToggleFullscreen={() => void toggleFullscreen()}
            onZoomChange={setZoom}
            quality={quality}
            relief={relief}
            status={status}
            statusText={statusText}
            stageRef={stageRef}
            t={t}
            zoom={zoom}
          />
          <aside aria-labelledby="embroidery-settings-title" className="embroidery-studio__settings">
            <div className="embroidery-studio__settings-header">
              <h2 className="embroidery-studio__settings-title" id="embroidery-settings-title">
                {t('sandbox.studio.settingsTitle')}
              </h2>
              <button className="embroidery-studio__link" onClick={() => {
                setZoom(100)
                clearPreview()
              }} type="button">
                {t('sandbox.controls.reset')}
              </button>
            </div>
            <div className="embroidery-studio__settings-scroll">
              <ArtworkDropzone
                fileInputRef={fileInputRef}
                handleDrop={handleDrop}
                isDragging={isDragging}
                onDragStateChange={setIsDragging}
                onLoadSample={loadSample}
                previewUrl={previewUrl}
                sourceFile={sourceFile}
                t={t}
              />
              <ThreadColorSection
                colors={svgColorInfo?.colors ?? []}
                hasMoreColors={hasMoreColors}
                hasUneditableColors={hasUneditableColors}
                onChange={handleSvgColorChange}
                onReset={resetSvgColors}
                onThreadColorsChange={onThreadColorsChange}
                replacements={colorReplacements}
                threadColors={threadColors}
                t={t}
              />
              <section className="embroidery-studio__section">
                <div className="embroidery-studio__section-heading">{t('sandbox.controls.density')}</div>
                <SegmentedControl
                  ariaLabel={t('sandbox.controls.density')}
                  onChange={onDensityChange}
                  options={['fine', 'medium', 'coarse'].map((option, index) => ({
                    label: t(`sandbox.controls.densityOptions.${option}`),
                    value: index + 1,
                  }))}
                  value={density}
                />
              </section>
              <section className="embroidery-studio__section">
                <div className="embroidery-studio__section-heading">{t('sandbox.controls.quality')}</div>
                <SegmentedControl
                  ariaLabel={t('sandbox.controls.quality')}
                  onChange={onQualityChange}
                  options={['simple', 'realistic'].map((option) => ({
                    label: t(`sandbox.controls.qualityOptions.${option}`),
                    value: option,
                  }))}
                  value={quality}
                />
              </section>
              <section className="embroidery-studio__section">
                <div className="embroidery-studio__section-heading">
                  <label htmlFor="sandbox-relief">{t('sandbox.controls.relief')}</label>
                  <output className="embroidery-studio__relief-value" htmlFor="sandbox-relief">{relief}%</output>
                </div>
                <input
                  aria-describedby={quality === 'simple' ? 'sandbox-relief-simple-note' : undefined}
                  className="studio-range"
                  disabled={quality === 'simple'}
                  id="sandbox-relief"
                  max="100"
                  min="0"
                  onChange={(event) => onReliefChange(Number(event.target.value))}
                  style={{ '--range-progress': `${relief}%` }}
                  type="range"
                  value={relief}
                />
                {quality === 'simple' ? (
                  <p className="embroidery-studio__relief-hint" id="sandbox-relief-simple-note">
                    {t('sandbox.controls.reliefSimpleNote')}
                  </p>
                ) : null}
              </section>
              <section className="embroidery-studio__section">
                <label className="embroidery-studio__checkbox">
                  <input
                    checked={treatWhiteAsBackground}
                    disabled={isSvgFile}
                    onChange={(event) => onTreatWhiteAsBackgroundChange(event.target.checked)}
                    type="checkbox"
                  />
                  {t('sandbox.controls.whiteBackground')}
                </label>
                <p className="embroidery-studio__checkbox-hint">
                  {isSvgFile ? t('sandbox.controls.svgWhiteBackgroundNote') : t('sandbox.studio.whiteBackgroundHint')}
                </p>
                {isSvgFile && svgHasText ? (
                  <p className="embroidery-studio__note">{t('sandbox.result.svgTextNote')}</p>
                ) : null}
              </section>
            </div>
          </aside>
        </div>
        <footer className="embroidery-studio__footer">
          <span className="embroidery-studio__privacy">
            <StudioIcon className="size-3.5" name="lock" />
            {t('sandbox.studio.privacy')}
          </span>
          <Link className="studio-button studio-button--secondary" to={`/${language}/contact`}>
            {t('sandbox.quoteButton')}
          </Link>
          <p className="embroidery-studio__quote-note">
            {t('sandbox.studio.quoteNote')}
            <a href={`mailto:${email}`}>{email}</a>
          </p>
        </footer>
      </main>
    </section>
  )
}

export default EmbroideryStudio
