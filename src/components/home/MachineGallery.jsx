import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import machinePhotos from '../../data/machine'
import Lightbox from '../Lightbox'
import './MachineGallery.css'

const PINNED_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

function MachineGallery() {
  const { t } = useTranslation()
  const { language } = useParams()
  const sectionRef = useRef(null)
  const pinRef = useRef(null)
  const trackRef = useRef(null)
  const progressRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [selectedImage, setSelectedImage] = useState(null)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [trigger, setTrigger] = useState(null)

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false)
  }, [])

  useLayoutEffect(() => {
    const section = sectionRef.current
    const pin = pinRef.current
    const track = trackRef.current
    const progressBar = progressRef.current
    const slides = Array.from(track.querySelectorAll('[data-gallery-slide]'))
    const pinnedMedia = window.matchMedia(PINNED_QUERY)
    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)')
    let observer
    let frame = 0
    let offsets = []
    let distance = 0
    let currentIndex = -1

    function update() {
      frame = 0
      if (!slides.length) return

      const pinned = section.dataset.pinned === 'true'
      let index = 0
      let progress

      if (pinned && distance > 0) {
        const traveled = -pin.getBoundingClientRect().top
        progress = Math.max(0, Math.min(1, traveled / distance))
        const position = progress * distance
        track.style.transform = `translate3d(${-position}px, 0, 0)`
        pin.classList.toggle('is-scrolling', traveled >= 0 && traveled <= distance)

        let closest = Infinity
        slides.forEach((slide, slideIndex) => {
          const delta = offsets[slideIndex] - offsets[0] - position
          const spacing = slides[1] ? offsets[1] - offsets[0] : 1
          const proximity = Math.min(1, Math.abs(delta) / spacing)
          slide.style.transform = `scale(${1 - proximity * 0.08})`
          slide.style.opacity = String(1 - proximity * 0.4)
          slide.querySelector('img').style.transform = `translate3d(${Math.max(-40, Math.min(40, delta / spacing * -40))}px, 0, 0)`
          if (Math.abs(delta) < closest) {
            closest = Math.abs(delta)
            index = slideIndex
          }
        })
      } else {
        const padding = parseFloat(window.getComputedStyle(track).paddingLeft) || 0
        let closest = Infinity
        slides.forEach((slide, slideIndex) => {
          const delta = Math.abs(offsets[slideIndex] - padding - track.scrollLeft)
          if (delta < closest) {
            closest = delta
            index = slideIndex
          }
        })
        progress = slides.length > 1 ? index / (slides.length - 1) : 0
      }

      progressBar.style.transform = `scaleX(${(1 + progress * (slides.length - 1)) / slides.length})`
      if (index !== currentIndex) {
        currentIndex = index
        setActiveIndex(index)
      }
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    function handleWindowScroll() {
      if (section.dataset.pinned === 'true') scheduleUpdate()
    }

    function measure() {
      offsets = slides.map((slide) => slide.offsetLeft)
      distance = Math.max(0, offsets[offsets.length - 1] - offsets[0])
      pin.style.setProperty('--gallery-distance', `${distance}px`)
      scheduleUpdate()
    }

    function configure() {
      observer?.disconnect()
      section.classList.remove('gallery-reveals-ready')
      section.dataset.pinned = String(pinnedMedia.matches && navigator.maxTouchPoints === 0 && slides.length > 1)
      pin.classList.remove('is-scrolling')
      track.style.removeProperty('transform')
      track.scrollLeft = 0
      slides.forEach((slide) => {
        slide.style.removeProperty('transform')
        slide.style.removeProperty('opacity')
        slide.querySelector('img').style.removeProperty('transform')
        slide.classList.remove('is-visible')
      })

      if (section.dataset.pinned !== 'true' && !motionMedia.matches && 'IntersectionObserver' in window) {
        observer = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible')
              observer.unobserve(entry.target)
            }
          })
        }, { root: track, threshold: 0.15 })
        slides.forEach((slide) => observer.observe(slide))
        section.classList.add('gallery-reveals-ready')
      }
      measure()
    }

    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(track)
    resizeObserver.observe(pin)
    pinnedMedia.addEventListener('change', configure)
    motionMedia.addEventListener('change', configure)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', handleWindowScroll, { passive: true })
    track.addEventListener('scroll', scheduleUpdate, { passive: true })
    configure()

    return () => {
      observer?.disconnect()
      resizeObserver.disconnect()
      pinnedMedia.removeEventListener('change', configure)
      motionMedia.removeEventListener('change', configure)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', handleWindowScroll)
      track.removeEventListener('scroll', scheduleUpdate)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  function goToSlide(index) {
    const track = trackRef.current
    const slides = track.querySelectorAll('[data-gallery-slide]')
    const target = Math.max(0, Math.min(slides.length - 1, index))
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

    if (sectionRef.current.dataset.pinned === 'true') {
      const distance = slides[target].offsetLeft - slides[0].offsetLeft
      window.scrollTo({ top: window.scrollY + pinRef.current.getBoundingClientRect().top + distance, behavior })
    } else {
      const padding = parseFloat(window.getComputedStyle(track).paddingLeft) || 0
      track.scrollTo({ left: slides[target].offsetLeft - padding, behavior })
    }
  }

  function handleTrackKeyDown(event) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      goToSlide(activeIndex + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }

  function handleTrackFocus(event) {
    const slide = event.target.closest('[data-gallery-slide]')
    if (slide && sectionRef.current.dataset.pinned === 'true') {
      const index = Number(slide.dataset.gallerySlide)
      if (index !== activeIndex) goToSlide(index)
    }
  }

  function openLightbox(image, event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setTrigger(event.currentTarget)
    setSelectedImage(image)
    setIsLightboxOpen(true)
  }

  return (
    <section aria-labelledby="machine-gallery-title" className="machine-gallery" ref={sectionRef}>
      <div className="machine-gallery-heading mx-auto max-w-2xl text-center" data-reveal>
        <h2 className="text-3xl font-bold tracking-tight text-text sm:text-4xl" id="machine-gallery-title">
          {t('home.gallery.title')}
        </h2>
      </div>

      <div className="machine-gallery-pin" ref={pinRef}>
        <div className="machine-gallery-viewport">
          <div
            aria-label={t('home.gallery.carousel')}
            className="machine-gallery-track"
            onFocusCapture={handleTrackFocus}
            onKeyDown={handleTrackKeyDown}
            ref={trackRef}
            role="region"
            tabIndex={0}
          >
            {machinePhotos.map((image, index) => (
              <figure className="machine-gallery-slide" data-gallery-slide={index} key={image.id}>
                <a
                  aria-label={t('home.gallery.openPhoto', { caption: t(image.captionKey) })}
                  className="machine-gallery-image-button"
                  href={image.fullSrc}
                  onClick={(event) => openLightbox(image, event)}
                >
                  <img
                    alt={t(image.altKey)}
                    decoding="async"
                    height={image.height}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    sizes="(min-width: 1024px) min(62vw, 65vh, calc(100vh - 180px)), (min-width: 683px) 560px, 82vw"
                    src={image.src}
                    srcSet={image.srcSet}
                    width={image.width}
                  />
                </a>
              </figure>
            ))}
          </div>

          <div className="machine-gallery-controls">
            <button
              aria-label={t('home.gallery.previous')}
              className="machine-gallery-arrow"
              disabled={activeIndex === 0}
              onClick={() => goToSlide(activeIndex - 1)}
              type="button"
            >
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <div className="machine-gallery-status">
              <span aria-hidden="true">{String(activeIndex + 1).padStart(2, '0')} / {String(machinePhotos.length).padStart(2, '0')}</span>
              <span aria-live="polite" className="sr-only">
                {t('home.gallery.position', { current: activeIndex + 1, total: machinePhotos.length })}
              </span>
              <span aria-hidden="true" className="machine-gallery-progress"><span ref={progressRef} /></span>
            </div>
            <button
              aria-label={t('home.gallery.next')}
              className="machine-gallery-arrow"
              disabled={activeIndex === machinePhotos.length - 1}
              onClick={() => goToSlide(activeIndex + 1)}
              type="button"
            >
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>
        </div>
      </div>

      <div className="machine-gallery-more text-center" data-reveal>
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-surface px-6 py-3 font-semibold text-text motion-safe:transition motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-105 motion-safe:hover:shadow-md motion-safe:active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          to={`/${language}/examples`}
        >
          {t('home.gallery.allExamples')}
        </Link>
      </div>

      <Lightbox
        captionId="machine-lightbox-caption"
        labels={{
          close: t('home.gallery.closeLightbox'),
          next: t('examples.lightbox.next'),
          previous: t('examples.lightbox.previous'),
        }}
        photos={selectedImage ? [{
          src: selectedImage.fullSrc,
          alt: t(selectedImage.altKey),
          caption: t(selectedImage.captionKey),
        }] : []}
        isOpen={isLightboxOpen}
        onClose={closeLightbox}
        trigger={trigger}
      />
    </section>
  )
}

export default MachineGallery
