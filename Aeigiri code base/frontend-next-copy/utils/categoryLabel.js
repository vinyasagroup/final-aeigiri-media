const CATEGORY_LABELS = {
  state: 'State',
  national: 'National',
  world: 'World',
  sports: 'Sports',
  business: 'Business',
  tech: 'Technology',
  environment: 'Environment',
  health: 'Health'
}

const titleCaseFromSlug = (value = '') =>
  String(value)
    .trim()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

export const getCategoryLabel = (category) => CATEGORY_LABELS[category] || titleCaseFromSlug(category)
