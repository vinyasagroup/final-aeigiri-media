"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Image as ImageIcon,
  Tags,
  Users,
  LogOut,
  Menu,
  X,
  ChevronLeft,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import ProtectedAdminRoute from "@/components/auth/ProtectedAdminRoute";

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const navigation = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Area Managers", href: "/admin/area_managers", icon: Users },
    { name: "Categories", href: "/admin/categories", icon: Tags },
    { name: "News", href: "/admin/articles", icon: FileText },
    { name: "Advertisements", href: "/admin/advertisements", icon: ImageIcon },
  ];

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <ProtectedAdminRoute>
      <div className="flex h-screen bg-background font-sans overflow-hidden">
        {/* Sidebar */}
        <div
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            isSidebarCollapsed ? "lg:-translate-x-full lg:w-0 lg:overflow-hidden" : "lg:translate-x-0 lg:w-64"
          } fixed inset-y-0 left-0 z-50 bg-white shadow-lg border-r border-primary-100 transform transition-all duration-300 ease-in-out lg:static lg:inset-0 shrink-0`}
        >
          {/* Logo & Close Sidebar Option */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-primary-100 bg-gradient-to-r from-primary-50 to-white">
            <Link href="/admin" className="flex items-center">
              <span className="text-xl font-bold text-primary-900">
                Admin Panel
              </span>
            </Link>
            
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

          {/* Navigation */}
          <nav className="mt-8">
            <div className="px-4 space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    pathname === item.href
                      ? "bg-primary-100 text-primary-900 border border-primary-200"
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
                  {user?.username || "admin"}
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
                  router.replace("/admin/login");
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
          <header className={`bg-white shadow-xs border-b border-primary-100 ${isSidebarCollapsed ? "block" : "lg:hidden"}`}>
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
                Admin Portal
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
    </ProtectedAdminRoute>
  );
}
