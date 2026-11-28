import { useState, useSyncExternalStore } from 'react'
import { preload } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import useTheme from '../../hooks/useTheme'

const THREAD_HUES = [22, 45, 170, 205, 22, 45, 170, 205, 22]
const LETTER_STITCH_INTERVAL = 1.5

function subscribeToMotion(callback) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function HeroVideo() {
  const [hasPlayed, setHasPlayed] = useState(false)
  const [hasError, setHasError] = useState(false)

  return (
    <video
      aria-hidden="true"
      autoPlay
      className={`home-hero-video${hasPlayed && !hasError ? ' is-visible' : ''}`}
      loop
      muted
      onError={(event) => {
        console.error('Unable to load the hero video.', event.currentTarget.error)
        setHasError(true)
      }}
      onPlaying={() => setHasPlayed(true)}
      playsInline
      preload="metadata"
      src={`${import.meta.env.BASE_URL}videos/home-hero.mp4`}
    />
  )
}

function Hero() {
  const { t } = useTranslation()
  const { language } = useParams()
  const { theme } = useTheme()
  const reducedMotion = useSyncExternalStore(subscribeToMotion, getReducedMotion, () => true)
  const title = t('home.title')
  const titleAccent = t('home.titleAccent')
  const titleCharacters = Array.from(titleAccent)
  const imageBase = `${import.meta.env.BASE_URL}images/home/hero-${theme}`
  const portraitSources = `${imageBase}-portrait-640.webp 640w, ${imageBase}-portrait-896.webp 896w`
  const landscapeSources = `${imageBase}-1440.webp 1440w, ${imageBase}-2560.webp 2560w`

  preload(`${imageBase}-portrait-640.webp`, {
    as: 'image',
    imageSrcSet: portraitSources,
    imageSizes: '100vw',
    media: '(max-width: 767px) and (orientation: portrait)',
    fetchPriority: 'high',
  })
  preload(`${imageBase}-1440.webp`, {
    as: 'image',
    imageSrcSet: landscapeSources,
    imageSizes: '100vw',
    media: '(min-width: 768px), (orientation: landscape)',
    fetchPriority: 'high',
  })

  return (
    <section
      aria-labelledby="home-hero-title"
      className="home-hero px-6 sm:px-10 lg:px-12"
    >
      <picture aria-hidden="true" className="home-hero-picture">
        <source
          media="(max-width: 767px) and (orientation: portrait)"
          sizes="100vw"
          srcSet={portraitSources}
        />
        <img
          alt=""
          className="home-hero-image"
          fetchPriority="high"
          height="1344"
          sizes="100vw"
          src={`${imageBase}-1440.webp`}
          srcSet={landscapeSources}
          width="3168"
        />
      </picture>
      {!reducedMotion && <HeroVideo />}
      <div className="home-hero-content w-full max-w-xl motion-safe:animate-fade-in-up motion-reduce:animate-none">
        <div className="home-hero-copy">
          <h1
            aria-label={`${title} ${titleAccent}`}
            className="home-hero-title max-w-3xl text-text"
            id="home-hero-title"
          >
            {title}{' '}
            <span className="sewn-word-wrap" key={language}>
              <span aria-hidden="true" className="sewn-word-outline">
                {titleCharacters.map((character, index) => (
                  <span
                    className="sewn-outline-letter"
                    key={`${character}-${index}`}
                    style={{
                      '--letter-delay': `${index * LETTER_STITCH_INTERVAL}s`,
                      '--thread-hue': `${THREAD_HUES[index % THREAD_HUES.length]}deg`,
                    }}
                  >
                    {character}
                  </span>
                ))}
              </span>
              <span className="sewn-word" data-text={titleAccent}>
                {titleCharacters.map((character, index) => (
                  <span
                    className="sewn-letter"
                    key={`${character}-${index}`}
                    style={{
                      '--letter-delay': `${index * LETTER_STITCH_INTERVAL}s`,
                      '--thread-hue': `${THREAD_HUES[index % THREAD_HUES.length]}deg`,
                    }}
                  >
                    {character}
                  </span>
                ))}
              </span>
            </span>
          </h1>

          <div className="home-hero-actions mt-8 flex flex-col items-start gap-3 sm:flex-row">
            
            
          </div>
        </div>
      </div>
      <svg
        aria-hidden="true"
        className="home-hero-wave"
        focusable="false"
        preserveAspectRatio="none"
        viewBox="0 0 1440 120"
      >
        <path d="M0 54 C250 6 420 100 720 72 C1010 45 1190 12 1440 58 L1440 120 L0 120 Z" />
      </svg>
    </section>
  )
}

export default Hero
