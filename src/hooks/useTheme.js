import { useEffect, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

const STORAGE_KEY = 'embrotech-theme'
const THEME_CHANGE_EVENT = 'embrotech-theme-change'
let activeTransition = null
let pendingTheme = null
let changeId = 0

function getTheme() {
  return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
}

function subscribe(callback) {
  window.addEventListener(THEME_CHANGE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}

function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const root = document.documentElement
    const nextTheme = (pendingTheme ?? getTheme()) === 'light' ? 'dark' : 'light'
    const currentChange = ++changeId
    pendingTheme = nextTheme

    function updateTheme() {
      if (currentChange !== changeId) return

      window.localStorage.setItem(STORAGE_KEY, nextTheme)
      root.dataset.theme = nextTheme
      pendingTheme = null
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
    }

    if (activeTransition) {
      activeTransition.skipTransition()
      activeTransition = null
      root.classList.remove('theme-switching')
    }

    if (
      !document.startViewTransition ||
      document.visibilityState !== 'visible' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      updateTheme()
      return
    }

    root.classList.add('theme-switching')
    const transition = document.startViewTransition(() => flushSync(updateTheme))
    activeTransition = transition
    transition.ready.catch((error) => {
      if (error.name !== 'AbortError' && error.name !== 'InvalidStateError') {
        console.error('Unable to animate the theme change.', error)
      }
    })
    transition.finished.finally(() => {
      if (activeTransition === transition) {
        activeTransition = null
        root.classList.remove('theme-switching')
      }
    })
  }

  return { theme, toggleTheme }
}

export default useTheme
