/**
 * Robust slugifier that handles special characters and non-ASCII scripts.
 * @param {string} text 
 * @returns {string}
 */
export function slugify(text) {
  if (!text) return '';

  const MAX_LENGTH = 60;

  // Strip all HTML tags, style attributes, and format tags before slugifying
  let cleanText = String(text)
    .replace(/<[^>]*>/g, '')
    .replace(/\{color:[^}]*\}/gi, '')
    .replace(/\{\/color\}/gi, '')
    .replace(/\{[a-z/]*\}/gi, '')
    .replace(/\*\*/g, '')
    .trim();

  let slug = cleanText
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\u0C80-\u0CFF-]+/g, '') // Remove all non-word chars except hyphens and Kannada characters
    .replace(/--+/g, '-')           // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text

  // Truncate to MAX_LENGTH
  if (slug.length > MAX_LENGTH) {
    slug = slug.substring(0, MAX_LENGTH);
    // Try to trim back to the last hyphen so we don't cut in the middle of a word/character
    const lastHyphen = slug.lastIndexOf('-');
    if (lastHyphen > 30) { // Only trim if we have a reasonable length left
      slug = slug.substring(0, lastHyphen);
    }
  }

  return slug.replace(/-+$/, ''); // Final trim in case truncation left a hyphen at the end
}
