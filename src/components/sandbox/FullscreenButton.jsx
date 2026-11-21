import { useTranslation } from 'react-i18next'

function FullscreenButton({ buttonRef, isFullscreen, onClick }) {
  const { t } = useTranslation()
  const label = t(isFullscreen ? 'sandbox.product.viewer.exitFullscreen' : 'sandbox.product.viewer.fullscreen')

  return (
    <button
      aria-label={label}
      className="studio-icon-button"
      onClick={onClick}
      ref={buttonRef}
      title={label}
      type="button"
    >
      {isFullscreen ? (
        <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M8 3v5H3M16 3v5h5M8 21v-5H3m13 5v-5h5" />
        </svg>
      ) : (
        <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
        </svg>
      )}
    </button>
  )
}

export default FullscreenButton
