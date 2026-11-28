import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import logo from '../../assets/logo/Logo.jpg'
import LanguageSwitcher from '../LanguageSwitcher'

function AboutFooter() {
  const { t } = useTranslation()
  const { language } = useParams()

  return (
    <footer className="editorial-footer site-footer glass-strong border-t border-border">
      <div className="editorial-inner editorial-footer-content">
        <Link className="editorial-footer-brand" to={`/${language}`}>
          <img alt="" height="40" src={logo} width="40" />
          {t('common.companyName')}
        </Link>
        <nav aria-label={t('about.editorial.footerNavigation')}>
          <Link to={`/${language}/production`}>{t('navigation.production')}</Link>
          <Link to={`/${language}/examples`}>{t('navigation.examples')}</Link>
          <Link to={`/${language}/contact`}>{t('navigation.contact')}</Link>
        </nav>
        <LanguageSwitcher />
        <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  )
}

export default AboutFooter
