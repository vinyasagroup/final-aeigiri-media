"use client";

import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { API_BASE_URL } from "@/utils/apiBase";

const AuthContext = createContext(null);
const TOKEN_KEY = "news_admin_token";
const USER_KEY = "news_admin_user";

const getStoredToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
};

const setStoredToken = (token) => {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

const getStoredUser = () => {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const setStoredUser = (user) => {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
};

export const authFetch = (path, options = {}) => {
  const token = getStoredToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;

  return fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  const [isLoading, setIsLoading] = useState(() => !getStoredUser());

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setStoredUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const response = await authFetch("/auth/me");
      if (response.ok) {
        const payload = await response.json();
        const freshUser = payload?.user || null;
        setUser(freshUser);
        setStoredUser(freshUser);
      } else {
        if (response.status === 401 || response.status === 403) {
          setStoredToken(null);
          setStoredUser(null);
          setUser(null);
        }
      }
    } catch (error) {
      console.warn("Auth session check error:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(async (username, password) => {
    const response = await authFetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error || "Unable to sign in");
    }

    if (payload?.token) {
      setStoredToken(payload.token);
    }

    const userObj = payload?.user || null;
    setUser(userObj);
    setStoredUser(userObj);
    return userObj;
  }, []);

  const registerUser = useCallback(async (data) => {
    const payloadBody = typeof data === "object" ? data : { username: data, role: "area_manager" };
    const response = await authFetch("/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadBody),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error || "Unable to register account");
    }

    if (payload?.token) {
      setStoredToken(payload.token);
    }

    const userObj = payload?.user || null;
    setUser(userObj);
    setStoredUser(userObj);
    return userObj;
  }, []);

  const updateProfile = useCallback(async (data) => {
    const response = await authFetch("/auth/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.error || "Unable to update profile");
    }

    if (payload?.token) {
      setStoredToken(payload.token);
    }

    const userObj = payload?.user || null;
    setUser(userObj);
    setStoredUser(userObj);
    return userObj;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authFetch("/auth/logout", { method: "POST" });
    } finally {
      setStoredToken(null);
      setStoredUser(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user && user.role === "admin"),
      isAreaManagerAuthenticated: Boolean(
        user && 
        user.role === "area_manager" && 
        (!user.accountStatus || user.accountStatus.toLowerCase() === "approved" || user.accountStatus.toLowerCase() === "active")
      ),
      login,
      register: registerUser,
      updateProfile,
      logout,
      refreshSession: loadSession,
    }),
    [user, isLoading, login, registerUser, updateProfile, logout, loadSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
