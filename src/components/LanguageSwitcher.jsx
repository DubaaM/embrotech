import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { FEATURES } from '../config'

function LanguageSwitcher({ onBeforeNavigate, onNavigate, studio = false }) {
  const { t } = useTranslation()
  const { language } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const pagePath = location.pathname.split('/').slice(2).join('/')
  const currentLanguage = language === 'en' ? 'en' : 'sk'

  function getLanguagePath(targetLanguage) {
    const isSandboxPath = pagePath === 'skusobna' || pagePath === 'try-it' || (!FEATURES.sandbox && pagePath === 'sandbox')
    const targetPagePath =
      isSandboxPath
        ? FEATURES.sandbox
          ? targetLanguage === 'sk'
            ? 'skusobna'
            : 'try-it'
          : ''
        : pagePath

    return `/${targetLanguage}${targetPagePath ? `/${targetPagePath}` : ''}${location.search}${location.hash}`
  }

  function handleLanguageClick(event, path) {
    onNavigate?.()
    if (!onBeforeNavigate) return

    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      void onBeforeNavigate()
      return
    }

    event.preventDefault()
    void Promise.resolve(onBeforeNavigate()).then(() => navigate(path))
  }

  const links = [
    { code: 'sk', label: t('language.slovakShort') },
    { code: 'en', label: t('language.englishShort') },
  ]

  return (
    <div
      aria-label={t('language.label')}
      className={studio
        ? 'studio-language-switcher'
        : 'flex items-center gap-1 text-sm font-semibold'}
      role="group"
    >
      {links.map(({ code, label }, index) => (
        <span className="inline-flex items-center gap-1" key={code}>
          {index ? (
            <span
              aria-hidden="true"
              className={studio ? 'studio-language-switcher__divider' : 'text-muted'}
            >
              |
            </span>
          ) : null}
          <Link
            aria-current={currentLanguage === code ? 'page' : undefined}
            className={studio
              ? 'studio-language-switcher__link'
              : 'rounded px-1 py-2 text-muted hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'}
            onClick={(event) => handleLanguageClick(event, getLanguagePath(code))}
            to={getLanguagePath(code)}
          >
            {label}
          </Link>
        </span>
      ))}
    </div>
  )
}

export default LanguageSwitcher
