/**
 * Calculate read time based on word count
 * Average reading speed: 200-250 words per minute
 * @param {string|Array} content - The content string or blocks array
 * @returns {number} Estimated read time in minutes
 */
export const calculateReadTime = (content) => {
  if (!content) return 1;
  
  let text = '';
  
  if (Array.isArray(content)) {
    // Extract text from builder blocks
    text = content
      .filter(block => block && ['paragraph', 'heading', 'subheading', 'title'].includes(block.type))
      .map(block => block.content || '')
      .join(' ');
  } else if (typeof content === 'string') {
    // Strip HTML tags for string content
    text = content.replace(/<[^>]*>?/gm, '');
  }

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount === 0) return 1;

  const minutes = Math.ceil(wordCount / 225); // Using 225 wpm as average
  return Math.max(1, minutes);
};

/**
 * Formats minutes into a display string (e.g., "5 min read")
 * @param {number} minutes 
 * @returns {string}
 */
export const formatReadTime = (minutes) => {
  const min = Number(minutes) || 1;
  return `${min} min read`;
};
