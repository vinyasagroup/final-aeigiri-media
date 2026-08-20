"use client";

import { useQuery } from "react-query";
import { API_BASE_URL } from "@/utils/apiBase";

export const useLocations = () => {
  const {
    data: locations = [],
    isLoading,
    error,
  } = useQuery(
    ["locations"],
    async () => {
      const response = await fetch(`${API_BASE_URL}/locations`);
      if (!response.ok) throw new Error("Network response was not ok");
      return response.json();
    },
    {
      staleTime: 60 * 60 * 1000,
      cacheTime: 60 * 60 * 1000,
    },
  );

  return { locations, isLoading, error };
};
