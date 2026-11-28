import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

test('editorial About content supports both languages and all garment states', () => {
  for (const language of ['sk', 'en']) {
    const translations = JSON.parse(readFileSync(new URL(`../../i18n/${language}.json`, import.meta.url), 'utf8'))
    const editorial = translations.about.editorial
    for (const key of ['headline', 'garmentsPrefix', 'chooseGarment', 'pauseGarments', 'resumeGarments', 'pauseLogos', 'resumeLogos', 'workwearPlaceholder', 'workshopPlaceholder', 'clientsNotice', 'logoPlaceholder', 'ctaTitle', 'footerNavigation']) {
      assert.ok(editorial[key]?.trim(), `${language}: missing about.editorial.${key}`)
    }
    for (const garment of ['shirt', 'cap', 'jacket', 'workwear']) {
      assert.ok(editorial.garments[garment]?.word?.trim(), `${language}: missing ${garment} word`)
      if (garment !== 'workwear') {
        assert.ok(editorial.garments[garment]?.alt?.trim(), `${language}: missing ${garment} image description`)
      }
    }
  }
})
