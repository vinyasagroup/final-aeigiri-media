const trimTrailingSlash = (value = "") => String(value).replace(/\/$/, "");

const rawApiBase = trimTrailingSlash(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000");

export const API_BASE_URL = rawApiBase.endsWith("/api")
  ? rawApiBase
  : `${rawApiBase}/api`;

