import { useEffect, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'

const motionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotion(callback) {
  const media = window.matchMedia(motionQuery)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getReducedMotion() {
  return window.matchMedia(motionQuery).matches
}

function useReducedMotion() {
  return useSyncExternalStore(subscribeToMotion, getReducedMotion, () => true)
}

export function GarmentCarousel({ garments }) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const garment = garments[index]

  useEffect(() => {
    if (paused || reducedMotion) return undefined

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % garments.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [garments.length, paused, reducedMotion])

  return (
    <section aria-labelledby="about-garments-title" className="editorial-section editorial-inner editorial-garments">
      <div>
        <p className="editorial-eyebrow">{t('about.editorial.garmentsEyebrow')}</p>
        <h2 className="editorial-garments-title" id="about-garments-title">
          {t('about.editorial.garmentsPrefix')}{' '}
          <span>{t(`about.editorial.garments.${garment.key}.word`)}</span>
        </h2>
        <div aria-label={t('about.editorial.chooseGarment')} className="editorial-motion-controls" role="group">
          {garments.map(({ key }, itemIndex) => (
            <button
              aria-pressed={index === itemIndex}
              key={key}
              onClick={() => { setIndex(itemIndex); setPaused(true) }}
              type="button"
            >
              {t(`about.editorial.garments.${key}.word`)}
            </button>
          ))}
        </div>
        {!reducedMotion && (
          <button className="editorial-pause" onClick={() => setPaused(!paused)} type="button">
            {t(paused ? 'about.editorial.resumeGarments' : 'about.editorial.pauseGarments')}
          </button>
        )}
      </div>
      {garment.src ? (
        <img alt={t(`about.editorial.garments.${garment.key}.alt`)} className="editorial-garment-image" decoding="async" loading="lazy" src={garment.src} />
      ) : (
        <div className="editorial-photo-placeholder editorial-garment-image">
          <span>{t('about.editorial.workwearPlaceholder')}</span>
        </div>
      )}
    </section>
  )
}

export function ClientMarquee() {
  const { t } = useTranslation()

  return (
    <section aria-labelledby="about-clients-title" className="editorial-section editorial-clients">
      <div className="editorial-inner">
        <p className="editorial-eyebrow">{t('about.editorial.clientsEyebrow')}</p>
        <h2 className="editorial-heading" id="about-clients-title">{t('about.editorial.clientsTitle')}</h2>
        <p>{t('about.editorial.clientsNotice')}</p>
      </div>
      <div aria-hidden="true" className="editorial-marquee">
        <div className="editorial-marquee-track">
          {[0, 1].map((copy) => (
            <div className="editorial-marquee-group" key={copy}>
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <span className="editorial-logo-placeholder" key={item}>{t('about.editorial.logoPlaceholder')}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
