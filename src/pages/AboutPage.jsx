import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import machineImage from '../assets/about/machine.webp'
import shirtImage from '../assets/about/shirt.webp'
import capImage from '../assets/about/cap.webp'
import jacketImage from '../assets/about/jacket.webp'
import detailImage1 from '../assets/about/detail-animal.webp'
import detailImage2 from '../assets/about/detail-blue.webp'
import detailImage3 from '../assets/about/detail-shell.webp'
import { ClientMarquee } from '../components/about/EditorialMotion'
import '../components/about/about-editorial.css'
import ContactCta from '../components/home/ContactCta'

const garments = [
  { key: 'shirt', src: shirtImage },
  { key: 'cap', src: capImage },
  { key: 'jacket', src: jacketImage },
  { key: 'workwear' },
]
const stats = [
  { key: 'experience', value: 25 },
  { key: 'projects', value: 25000 },
  { key: 'clients', value: 100 },
]
const values = [
  { key: 'quality', src: detailImage1, altKey: 'home.gallery.photos.animal.alt' },
  { key: 'precision', src: detailImage2, altKey: 'home.gallery.photos.bmw.alt' },
  { key: 'individual', src: detailImage3, altKey: 'home.gallery.photos.shell.alt' },
]

function AboutPage() {
  const { t, i18n } = useTranslation()
  const { language } = useParams()
  const formatter = new Intl.NumberFormat(i18n.resolvedLanguage)

  return (
    <div className="editorial-about">
      <section aria-labelledby="about-title" className="editorial-section editorial-hero editorial-inner">
        <p className="editorial-eyebrow">{t('about.hero.title')}</p>
        <h1 id="about-title">{t('about.editorial.headline')}</h1>
        <p className="editorial-hero-intro">{t('about.hero.description')}</p>
      </section>


        <section aria-labelledby="about-stats-title" className="editorial-section editorial-inner">
          <p className="editorial-eyebrow">{t('about.editorial.statsEyebrow')}</p>
          <h2 className="editorial-heading" id="about-stats-title">{t('about.stats.title')}</h2>
          <dl className="editorial-stats">
            {stats.map(({ key, value }) => (
              <div className="editorial-stat" key={key}>
                <dt>{t(`about.stats.items.${key}`)}</dt>
                <dd>{formatter.format(value)}+</dd>
              </div>
            ))}
          </dl>
        </section>

      <ClientMarquee />

      <ContactCta></ContactCta>
    </div>
  )
}

export default AboutPage
