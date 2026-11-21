import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import useTheme from '../../hooks/useTheme.js'
import ThemeToggle from '../ThemeToggle.jsx'

export function StudioThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  return <ThemeToggle className="studio-theme-toggle" theme={theme} toggleTheme={toggleTheme} />
}

export function StudioHomeLink({ onNavigate }) {
  const { t } = useTranslation()
  const { language } = useParams()
  const navigate = useNavigate()
  const homePath = `/${language || 'sk'}`

  function handleClick(event) {
    if (!onNavigate) return

    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      void onNavigate()
      return
    }

    event.preventDefault()
    void Promise.resolve(onNavigate()).then(() => navigate(homePath))
  }

  return (
    <Link
      aria-label={t('sandbox.studio.backHome')}
      className="studio-home-link"
      onClick={handleClick}
      to={homePath}
    >
      <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9M9 21v-7h6v7" />
      </svg>
      <span>{t('sandbox.studio.backHome')}</span>
    </Link>
  )
}

export function StudioStepper({ activeStep, canContinue, onStepChange }) {
  const { t } = useTranslation()
  const isEmbroidery = activeStep === 'embroidery'

  return (
    <nav aria-label={t('sandbox.studio.stepperLabel')} className="studio-stepper">
      <button
        aria-current={isEmbroidery ? 'step' : undefined}
        className="studio-stepper__step"
        onClick={() => onStepChange('editor')}
        type="button"
      >
        {t('sandbox.studio.stepEmbroidery')}
      </button>
      <svg aria-hidden="true" className="studio-stepper__arrow" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </svg>
      <button
        aria-current={!isEmbroidery ? 'step' : undefined}
        className="studio-stepper__step"
        disabled={isEmbroidery && !canContinue}
        onClick={() => onStepChange('product')}
        type="button"
      >
        {t('sandbox.studio.stepGarment')}
      </button>
    </nav>
  )
}
