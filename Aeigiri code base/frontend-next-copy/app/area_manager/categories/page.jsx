"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AreaManagerCategories() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/area_manager");
  }, [router]);

  return (
    <div className="flex h-64 items-center justify-center text-neutral-500">
      Redirecting to dashboard...
    </div>
  );
}
