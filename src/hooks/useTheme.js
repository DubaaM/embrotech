import { useEffect, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'embrotech-theme'
const THEME_CHANGE_EVENT = 'embrotech-theme-change'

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
    window.localStorage.setItem(STORAGE_KEY, getTheme() === 'light' ? 'dark' : 'light')
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
  }

  return { theme, toggleTheme }
}

export default useTheme
