"use client";

import { useMemo } from "react";
import { useQuery } from "react-query";
import { API_BASE_URL } from "@/utils/apiBase";
import { authFetch } from "@/contexts/AuthContext";

export const useArticles = (options = {}) => {
  const {
    category,
    featured = false,
    breaking = false,
    limit,
    excludeId,
    searchQuery,
    author,
    createdById,
  } = options;

  const queryKey = [
    "articles",
    { category, featured, breaking, limit, excludeId, searchQuery, author, createdById },
  ];

  const {
    data: articles = [],
    isLoading,
    error,
    refetch,
  } = useQuery(
    queryKey,
    async () => {
      const params = new URLSearchParams();
      if (category) params.append("category", category);
      if (featured) params.append("featured", "true");
      if (breaking) params.append("breaking", "true");
      if (limit) params.append("limit", limit);
      if (excludeId) params.append("excludeId", excludeId);
      if (searchQuery) params.append("search", searchQuery);
      if (author) params.append("author", author);
      if (createdById) params.append("createdById", createdById);

      const queryString = params.toString();
      const url = `${API_BASE_URL}/articles${queryString ? `?${queryString}` : ""}`;

      const response = await authFetch(url);

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();
      return data;
    },
    {
      staleTime: 10 * 1000,
      cacheTime: 5 * 60 * 1000,
    },
  );

  return {
    articles,
    isLoading,
    error,
    refetch,
    totalCount: articles.length,
  };
};

export const useArticle = (slug) => {
  const queryKey = ["article", slug];

  const {
    data: article,
    isLoading,
    error,
  } = useQuery(
    queryKey,
    async () => {
      const response = await fetch(`${API_BASE_URL}/articles/${slug}`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Article not found");
        }
        throw new Error("Network response was not ok");
      }

      const data = await response.json();
      return data;
    },
    {
      enabled: !!slug,
      staleTime: 10 * 1000,
    },
  );

  return {
    article,
    isLoading,
    error,
  };
};

export const useHeroArticles = () => {
  const { articles, isLoading, error } = useArticles({ limit: 10 });

  const heroArticles = useMemo(() => {
    if (!articles || !Array.isArray(articles) || articles.length === 0) return [];
    
    // Featured articles first, followed by all recent news articles
    const featured = articles.filter(a => a.isFeatured);
    const nonFeatured = articles.filter(a => !a.isFeatured);
    
    const combined = [...featured, ...nonFeatured];
    
    // De-duplicate by id
    const seen = new Set();
    const result = [];
    for (const item of combined) {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }

    return result.slice(0, 8);
  }, [articles]);

  return {
    articles: heroArticles,
    isLoading,
    error,
  };
};

export const useBreakingNews = () => {
  return useArticles({ breaking: true, limit: 10 });
};

export const useLatestNews = () => {
  return useArticles({ limit: 15 });
};

export const useRelatedArticles = (currentArticle) => {
  const relatedOptions = useMemo(() => {
    if (!currentArticle) return {};

    return {
      category: currentArticle.category,
      excludeId: currentArticle.id,
      limit: 6,
    };
  }, [currentArticle]);

  return useArticles(relatedOptions);
};
