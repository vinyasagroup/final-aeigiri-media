export const handleImageError = (event) => {
  const target = event.currentTarget
  target.onerror = null
  const wrapper = target.closest('[data-image-wrapper]')
  if (wrapper) {
    wrapper.style.display = 'none'
    return
  }
  target.style.display = 'none'
}
