import { useTranslation } from 'react-i18next'
import { GARMENT_COLORS } from '../../data/garmentViewerConfig.js'

function ColorPicker({ onChange, value }) {
  const { t } = useTranslation()

  return (
    <fieldset className="garment-studio__color-picker">
      <legend className="sr-only">{t('sandbox.product.studio.garmentColor')}</legend>
      <div className="garment-studio__swatches">
        {GARMENT_COLORS.map(({ hex, id }) => {
          const label = t(`sandbox.product.viewer.colors.${id}`)
          const selected = value.toLowerCase() === hex.toLowerCase()
          const checkColor = id === 'white' || id === 'cream' || id === 'yellow'
            ? '#2A1A0E'
            : '#FFFFFF'
          return (
            <button
              aria-label={label}
              aria-pressed={selected}
              className="garment-studio__swatch"
              key={id}
              onClick={() => onChange(hex)}
              style={{ '--swatch-color': hex, '--swatch-check': checkColor }}
              title={label}
              type="button"
            >
              {selected ? (
                <svg aria-hidden="true" className="size-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : null}
            </button>
          )
        })}
        <label
          className="garment-studio__custom-swatch"
          title={t('sandbox.product.viewer.customColor')}
        >
          <span aria-hidden="true">+</span>
          <input
            aria-label={t('sandbox.product.viewer.customColor')}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            type="color"
            value={value}
          />
        </label>
      </div>
    </fieldset>
  )
}

export default ColorPicker
