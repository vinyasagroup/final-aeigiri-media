"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/contexts/AuthContext";

export default function ProtectedAdminRoute({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== "/admin/login") {
      router.replace(`/admin/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader size="lg" text="Checking admin access..." />
      </div>
    );
  }

  if (!isAuthenticated && pathname !== "/admin/login") {
    return null; // Will redirect in useEffect
  }

  return children;
}
