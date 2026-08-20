"use client";

import { useQuery } from "react-query";
import { API_BASE_URL } from "@/utils/apiBase";

export const useCategories = () => {
  const {
    data: categories = {},
    isLoading,
    error,
    refetch,
  } = useQuery(
    ["categories"],
    async () => {
      const response = await fetch(`${API_BASE_URL}/categories`);
      if (!response.ok) throw new Error("Network response was not ok");
      return response.json();
    },
    {
      staleTime: 60 * 60 * 1000,
      cacheTime: 60 * 60 * 1000,
    },
  );

  return { categories, isLoading, error, refetch };
};
