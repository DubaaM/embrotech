const photos = [
  { name: 'photo-1', translation: 'bmw', width: 2048, height: 2076 },
  { name: 'photo-2', translation: 'animal', width: 2048, height: 2048 },
  { name: 'photo-3', translation: 'adidas', width: 2048, height: 2048 },
  { name: 'photo-4', translation: 'shield', width: 2048, height: 2048 },
  { name: 'photo-5', translation: 'nike', width: 2048, height: 2048 },
  { name: 'photo-6', translation: 'shell', width: 2048, height: 2048 },
]

const machinePhotos = photos.map(({ name, translation, width, height }) => {
  const imageBase = `${import.meta.env.BASE_URL}images/gallery/${name}`
  return {
    id: name,
    src: `${imageBase}-1280.webp`,
    fullSrc: `${imageBase}-2048.webp`,
    srcSet: `${imageBase}-640.webp 640w, ${imageBase}-1280.webp 1280w, ${imageBase}-2048.webp 2048w`,
    width,
    height,
    altKey: `home.gallery.photos.${translation}.alt`,
    captionKey: `home.gallery.photos.${translation}.caption`,
  }
})

export default machinePhotos
