export const BOOKMARK_STORAGE_KEY = "bookmarkedArticles";

export const getBookmarkedSlugs = () => {
  if (typeof window === "undefined") return [];

  try {
    const saved = JSON.parse(localStorage.getItem(BOOKMARK_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
};

export const isBookmarked = (slug) => getBookmarkedSlugs().includes(slug);

export const toggleBookmarkSlug = (slug) => {
  const existing = getBookmarkedSlugs();
  const index = existing.indexOf(slug);

  if (index >= 0) {
    existing.splice(index, 1);
  } else {
    existing.push(slug);
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(existing));
    window.dispatchEvent(new Event("bookmarks:changed"));
  }

  return {
    slugs: existing,
    isBookmarked: existing.includes(slug),
  };
};
