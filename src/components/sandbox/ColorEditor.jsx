import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import threadColors, { ALLOW_CUSTOM_COLORS } from '../../data/threadColors.js'

function getThreadColorName(hex, language) {
  return threadColors.find((color) => color.hex.toLowerCase() === hex?.toLowerCase())
    ?.name[language] ?? ''
}

function ColorEditor({
  colors,
  hasMoreColors,
  hasUneditableColors,
  onChange,
  onReset,
  replacements,
  selectedThreadCount,
}) {
  const { t, i18n } = useTranslation()
  const [activeColor, setActiveColor] = useState(null)
  const [selectedColor, setSelectedColor] = useState('')
  const activeSwatchRef = useRef(null)
  const language = (i18n.resolvedLanguage ?? i18n.language).split('-')[0]
  const locale = language === 'sk' ? 'sk' : 'en'
  const selectedSourceColor = colors.some(({ hex }) => hex === selectedColor)
    ? selectedColor
    : colors[0]?.hex
  const replacement = selectedSourceColor
    ? replacements[selectedSourceColor] ?? selectedSourceColor
    : ''
  const hasReplacements = Object.keys(replacements).length > 0
  const effectiveColorCount = new Set(
    colors.map(({ hex }) => (replacements[hex] ?? hex).toLowerCase()),
  ).size

  function closePalette(event) {
    if (event.key === 'Escape' && activeColor) {
      event.preventDefault()
      setActiveColor(null)
      activeSwatchRef.current?.focus()
    }
  }

  function chooseColor(sourceColor, nextColor) {
    onChange(sourceColor, nextColor)
    setActiveColor(null)
    activeSwatchRef.current?.focus()
  }

  function selectColor(hex) {
    activeSwatchRef.current = document.activeElement
    setSelectedColor(hex)
    setActiveColor((current) => current === hex ? null : hex)
  }

  return (
    <div className="embroidery-studio__color-editor" onKeyDown={closePalette}>
      <div className="embroidery-studio__color-editor-head">
        <button
          aria-controls="sandbox-color-editor-content"
          aria-expanded={Boolean(activeColor)}
          className="embroidery-studio__color-dropdown"
          onClick={() => setActiveColor((current) => current ? null : selectedSourceColor || 'colors')}
          type="button"
        >
          <span>{t('sandbox.colorEditor.title')}</span>
          <svg aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
            <path d="m7 10 5 5 5-5" />
          </svg>
        </button>
        <button
          aria-label={t('sandbox.colorEditor.reset')}
          className="embroidery-studio__link"
          disabled={!hasReplacements}
          onClick={onReset}
          type="button"
        >
          {t('sandbox.colorEditor.reset')}
        </button>
      </div>
      {colors.length ? (
        <div aria-label={t('sandbox.colorEditor.palette')} className="embroidery-studio__color-swatches" role="group">
          {colors.map(({ hex }) => {
            const swatch = replacements[hex] ?? hex
            const selected = (selectedSourceColor === hex)
            const replacementName = replacements[hex]
              ? getThreadColorName(swatch, locale)
              : ''
            return (
              <button
                aria-label={replacementName
                  ? t('sandbox.colorEditor.changeColorNamed', {
                      color: hex.toUpperCase(),
                      name: replacementName,
                    })
                  : t('sandbox.colorEditor.changeColor', { color: hex.toUpperCase() })}
                aria-pressed={selected}
                className="embroidery-studio__thread-swatch"
                key={hex}
                onClick={(event) => {
                  activeSwatchRef.current = event.currentTarget
                  selectColor(hex)
                }}
                ref={selected ? activeSwatchRef : undefined}
                style={{ '--thread-swatch': swatch }}
                title={hex.toUpperCase()}
                type="button"
              />
            )
          })}
          <span className="embroidery-studio__color-count">
            {t('sandbox.studio.colorCount', { count: colors.length })}
          </span>
        </div>
      ) : (
        <p className="embroidery-studio__relief-hint">{t('sandbox.studio.colorEditorHint')}</p>
      )}
      {effectiveColorCount > selectedThreadCount ? (
        <p className="embroidery-studio__relief-hint">{t('sandbox.studio.colorCountHint')}</p>
      ) : null}
      <div hidden={!activeColor} id="sandbox-color-editor-content">
        {selectedSourceColor ? (
          <div aria-label={t('sandbox.colorEditor.palette')} className="embroidery-studio__palette" role="group">
            {threadColors.map((threadColor) => {
              const name = threadColor.name[locale]
              return (
                <button
                  aria-pressed={replacement.toLowerCase() === threadColor.hex.toLowerCase()}
                  className="embroidery-studio__palette-button"
                  key={threadColor.id}
                  onClick={() => chooseColor(selectedSourceColor, threadColor.hex)}
                  type="button"
                >
                  <span aria-hidden="true" className="embroidery-studio__palette-swatch" style={{ backgroundColor: threadColor.hex }} />
                  <span className="truncate">{name}</span>
                </button>
              )
            })}
            {ALLOW_CUSTOM_COLORS ? (
              <label className="embroidery-studio__custom-color">
                <span>{t('sandbox.colorEditor.custom')}</span>
                <input
                  aria-label={t('sandbox.colorEditor.custom')}
                  onChange={(event) => onChange(selectedSourceColor, event.target.value.toLowerCase())}
                  type="color"
                  value={replacement}
                />
              </label>
            ) : null}
          </div>
        ) : null}
        {hasUneditableColors ? (
          <p className="embroidery-studio__relief-hint">{t('sandbox.colorEditor.uneditableNote')}</p>
        ) : null}
        {hasMoreColors ? (
          <p className="embroidery-studio__relief-hint">{t('sandbox.colorEditor.limitNote')}</p>
        ) : null}
        {!colors.length && !hasUneditableColors ? (
          <p className="embroidery-studio__relief-hint">{t('sandbox.studio.colorEditorHint')}</p>
        ) : null}
      </div>
    </div>
  )
}

export default ColorEditor
