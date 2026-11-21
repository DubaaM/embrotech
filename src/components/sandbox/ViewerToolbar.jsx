import { useTranslation } from 'react-i18next'

function ToolbarIcon({ name }) {
  const paths = {
    reset: <path d="M20 11a8 8 0 0 0-14.9-4L3 10m0-6v6h6m-5 3a8 8 0 0 0 14.9 4L21 14m0 6v-6h-6" />,
    left: <path d="M14 7 9 12l5 5" />,
    right: <path d="m10 7 5 5-5 5" />,
    rotate: <path d="M20 11a8 8 0 0 0-14.9-4L3 10m0-6v6h6m-5 3a8 8 0 0 0 14.9 4L21 14m0 6v-6h-6" />,
  }

  return (
    <svg aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      {paths[name]}
    </svg>
  )
}

function ViewerToolbar({
  autoRotate,
  onReset,
  onRotateLeft,
  onRotateRight,
  onToggleAutoRotate,
  onZoomIn,
  onZoomOut,
  viewerStatus,
  zoomPercent,
}) {
  const { t } = useTranslation()
  const disabled = viewerStatus !== 'ready'

  return (
    <div aria-label={t('sandbox.product.viewer.toolbarLabel')} className="garment-studio__toolbar" role="group">
      <button
        aria-label={t('sandbox.product.viewer.resetCamera')}
        className="garment-studio__toolbar-button"
        disabled={disabled}
        onClick={onReset}
        title={t('sandbox.product.viewer.resetCamera')}
        type="button"
      >
        <ToolbarIcon name="reset" />
        <span className="hidden sm:inline">{t('sandbox.product.viewer.resetCamera')}</span>
      </button>
      <span aria-hidden="true" className="garment-studio__toolbar-divider" />
      <button
        aria-label={t('sandbox.product.zoomOut')}
        className="garment-studio__toolbar-button"
        disabled={disabled}
        onClick={onZoomOut}
        title={t('sandbox.product.zoomOut')}
        type="button"
      >
        <span aria-hidden="true" className="text-base leading-none">−</span>
      </button>
      <output aria-label={t('sandbox.studio.zoomLevel')} className="garment-studio__zoom-value">
        {zoomPercent}%
      </output>
      <button
        aria-label={t('sandbox.product.zoomIn')}
        className="garment-studio__toolbar-button"
        disabled={disabled}
        onClick={onZoomIn}
        title={t('sandbox.product.zoomIn')}
        type="button"
      >
        <span aria-hidden="true" className="text-base leading-none">+</span>
      </button>
      <span aria-hidden="true" className="garment-studio__toolbar-divider" />
      <button
        aria-label={t('sandbox.product.rotateLeft')}
        className="garment-studio__toolbar-button"
        disabled={disabled}
        onClick={onRotateLeft}
        title={t('sandbox.product.rotateLeft')}
        type="button"
      >
        <ToolbarIcon name="left" />
      </button>
      <button
        aria-label={t('sandbox.product.rotateRight')}
        className="garment-studio__toolbar-button"
        disabled={disabled}
        onClick={onRotateRight}
        title={t('sandbox.product.rotateRight')}
        type="button"
      >
        <ToolbarIcon name="right" />
      </button>
      <button
        aria-label={t(autoRotate ? 'sandbox.product.viewer.stopAutoRotate' : 'sandbox.product.viewer.startAutoRotate')}
        aria-pressed={autoRotate}
        className={`garment-studio__toolbar-button ${autoRotate ? 'is-active' : ''}`}
        disabled={disabled}
        onClick={onToggleAutoRotate}
        title={t(autoRotate ? 'sandbox.product.viewer.stopAutoRotate' : 'sandbox.product.viewer.startAutoRotate')}
        type="button"
      >
        <ToolbarIcon name="rotate" />
      </button>
    </div>
  )
}

export default ViewerToolbar
