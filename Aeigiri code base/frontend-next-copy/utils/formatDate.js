/**
 * Format date in English style using native JS date utilities
 * @param {string|Date} date - Date to format
 * @param {string} formatType - Type of formatting (relative, full, time, date)
 * @returns {string} Formatted date string
 */
const toDateObj = (date) => {
  if (!date) return new Date();
  if (date instanceof Date) return date;
  return new Date(date);
};

const isSameDay = (d1, d2) => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

const isToday = (dateObj) => isSameDay(dateObj, new Date());

const isYesterday = (dateObj) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return isSameDay(dateObj, yesterday);
};

const formatTime = (dateObj) => {
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const formatShortDate = (dateObj) => {
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
};

const formatFullDate = (dateObj) => {
  const monthDayYear = dateObj.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  });
  return `${monthDayYear} at ${formatTime(dateObj)}`;
};

export const formatDate = (date, formatType = 'relative') => {
  const dateObj = toDateObj(date);
  if (isNaN(dateObj.getTime())) return '';

  switch (formatType) {
    case 'relative': {
      if (isToday(dateObj)) {
        return `Today ${formatTime(dateObj)}`;
      }
      if (isYesterday(dateObj)) {
        return `Yesterday ${formatTime(dateObj)}`;
      }
      const diffMs = new Date() - dateObj;
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }

    case 'full':
      return formatFullDate(dateObj);

    case 'time':
      return formatTime(dateObj);

    case 'date':
      return formatShortDate(dateObj);

    default:
      return formatShortDate(dateObj);
  }
};

/**
 * Format date for article display
 * @param {string|Date} date - Article publication date
 * @returns {string} Formatted date with English text
 */
export const formatArticleDate = (date) => {
  const dateObj = toDateObj(date);
  if (isNaN(dateObj.getTime())) return '';

  if (isToday(dateObj)) {
    return `Today ${formatTime(dateObj)}`;
  }

  if (isYesterday(dateObj)) {
    return `Yesterday ${formatTime(dateObj)}`;
  }

  const hoursAgo = Math.floor((new Date() - dateObj) / (1000 * 60 * 60));

  if (hoursAgo < 24 && hoursAgo >= 0) {
    return `${hoursAgo} hour${hoursAgo > 1 ? 's' : ''} ago`;
  }

  const daysAgo = Math.floor(hoursAgo / 24);

  if (daysAgo <= 7 && daysAgo > 0) {
    return `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago`;
  }

  return formatShortDate(dateObj);
};