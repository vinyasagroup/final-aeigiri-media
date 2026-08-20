"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Tags,
  User,
  LogOut,
  Menu,
  X,
  MapPin,
  ChevronLeft,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedAreaManagerRoute from "@/components/auth/ProtectedAreaManagerRoute";

export default function AreaManagerLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const navigation = [
    { name: "Dashboard", href: "/area_manager", icon: LayoutDashboard },
    { name: "News", href: "/area_manager/articles", icon: FileText },
    { name: "Profile", href: "/area_manager/profile", icon: User },
  ];

  if (pathname === "/area_manager/login" || pathname === "/area_manager/register") {
    return <>{children}</>;
  }

  return (
    <ProtectedAreaManagerRoute>
      <div className="flex h-screen bg-background font-sans overflow-hidden">
        {/* Sidebar */}
        <div
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            isSidebarCollapsed ? "lg:-translate-x-full lg:w-0 lg:overflow-hidden" : "lg:translate-x-0 lg:w-64"
          } fixed inset-y-0 left-0 z-50 bg-white shadow-lg border-r border-primary-100 transform transition-all duration-300 ease-in-out lg:static lg:inset-0 shrink-0`}
        >
          {/* Logo & Close Sidebar Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-primary-100 bg-gradient-to-r from-primary-50 to-white">
            <Link href="/area_manager" className="flex items-center gap-2">
              <div className="p-1.5 bg-primary-600 text-white rounded-lg">
                <MapPin className="h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-primary-900">
                Area Manager
              </span>
            </Link>
            
            {/* Desktop & Mobile Close Sidebar Option */}
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setIsSidebarCollapsed(true);
              }}
              className="p-1.5 text-neutral-400 hover:text-purple-700 hover:bg-purple-50 rounded-xl transition flex items-center justify-center"
              title="Close Sidebar"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          {/* Sidebar Profile Card */}
          <div className="p-4 border-b border-purple-100 bg-gradient-to-br from-purple-50 via-white to-purple-50/50">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="relative">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-600 to-purple-900 text-white flex items-center justify-center font-black text-xl shadow-md border-2 border-white overflow-hidden">
                  {user?.profilePhoto ? (
                    <img src={user.profilePhoto} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (user?.fullName || user?.username || "A").charAt(0).toUpperCase()
                  )}
                </div>
                <div className="absolute bottom-0 right-0 h-4 w-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[8px] font-bold">
                  ✓
                </div>
              </div>

              <div className="space-y-0.5 min-w-0 w-full">
                <div className="font-extrabold text-neutral-900 text-sm truncate">
                  {user?.fullName || user?.username || "Area Manager"}
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Partner
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="mt-4">
            <div className="px-4 space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    pathname === item.href
                      ? "bg-primary-100 text-primary-900 border border-primary-200 font-semibold"
                      : "text-neutral-600 hover:bg-primary-50 hover:text-primary-700"
                  }`}
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.name}
                </Link>
              ))}
            </div>
          </nav>

          {/* Bottom actions */}
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-primary-100 bg-white/90 backdrop-blur-sm">
            <div className="space-y-2">
              <div className="px-4 py-2 text-xs text-neutral-500">
                Signed in as{" "}
                <span className="font-medium text-neutral-700">
                  {user?.username || "Area Manager"}
                </span>
              </div>
              <Link
                href="/"
                className="flex items-center px-4 py-2 text-sm font-medium text-neutral-600 rounded-lg hover:bg-primary-50 hover:text-primary-700"
              >
                <LogOut className="h-5 w-5 mr-3" />
                Back to Site
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.replace("/area_manager/login");
                }}
                className="flex w-full items-center px-4 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50"
              >
                <LogOut className="h-5 w-5 mr-3" />
                Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar (Mobile + Desktop Open Sidebar Option) */}
          <header className={`bg-white shadow-xs border-b border-purple-100 ${isSidebarCollapsed ? "block" : "lg:hidden"}`}>
            <div className="flex items-center justify-between h-14 px-4">
              <button
                type="button"
                onClick={() => {
                  if (isSidebarCollapsed) setIsSidebarCollapsed(false);
                  setSidebarOpen(true);
                }}
                className="p-2 bg-purple-50 hover:bg-purple-100 text-purple-900 rounded-xl border border-purple-200 shadow-2xs transition flex items-center justify-center"
                title="Toggle Sidebar"
              >
                <Menu className="h-5 w-5 text-purple-700" />
              </button>
              <h1 className="text-sm font-extrabold text-neutral-800">
                Area Manager Portal
              </h1>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-auto bg-neutral-50/50">
            {children}
          </main>
        </div>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-primary-950/70 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </ProtectedAreaManagerRoute>
  );
}
