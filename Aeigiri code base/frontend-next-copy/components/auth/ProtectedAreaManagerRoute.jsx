"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/contexts/AuthContext";

export default function ProtectedAreaManagerRoute({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAreaManagerAuthenticated, isLoading } = useAuth();

  const isPublicAuthPage = pathname === "/area_manager/login" || pathname === "/area_manager/register";

  useEffect(() => {
    if (!isLoading && !isAreaManagerAuthenticated && !isPublicAuthPage) {
      router.replace(`/area_manager/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [isAreaManagerAuthenticated, isLoading, router, pathname, isPublicAuthPage]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader size="lg" text="Checking Area Manager access..." />
      </div>
    );
  }

  if (!isAreaManagerAuthenticated && !isPublicAuthPage) {
    return null;
  }

  return children;
}
