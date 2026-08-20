"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Menu,
  X,
  Home,
  Bookmark,
  MoreHorizontal,
  UserCheck,
} from "lucide-react";
import Logo from "@/components/common/Logo";
import BreakingNews from "@/components/news/BreakingNews";
import { useCategories } from "@/hooks/useCategories";

const Header = ({ scrollY, isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { categories } = useCategories();
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

  const isHeaderFixed = scrollY > 100;

  const dynamicNavLinks = Object.values(categories || {})
    .sort((a, b) => {
      const p1 = a.priority !== null && a.priority !== undefined ? a.priority : 9999;
      const p2 = b.priority !== null && b.priority !== undefined ? b.priority : 9999;
      if (p1 !== p2) return p1 - p2;
      return String(a.slug).localeCompare(String(b.slug));
    })
    .map(cat => ({
      localName: cat.localName || cat.slug,
      englishName: cat.englishName || cat.slug,
      path: `/category/${cat.slug}`,
    }));

  const visibleLinks = dynamicNavLinks.slice(0, 5);
  const hiddenLinks = dynamicNavLinks.slice(5);

  const handleLogoClick = () => {
    router.push("/");
  };

  return (
    <>
      <motion.header
        className={`w-full bg-white z-50 transition-all duration-300 ${
          isHeaderFixed ? "fixed top-0 shadow-md" : "relative border-b border-neutral-100"
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
      >
        {/* Top bar (Breaking News) */}
        {!isHeaderFixed && <BreakingNews />}

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-20">
            {/* Logo */}
            <div className="flex-shrink-0 cursor-pointer flex items-center" onClick={handleLogoClick}>
              <Logo className="h-8 sm:h-12 w-auto max-w-[160px] sm:max-w-none" />
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:block flex-1 mx-8">
              <div className="flex items-center space-x-6 justify-center">
                <Link
                  href="/"
                  className={`flex items-center gap-1.5 font-medium transition-colors text-sm uppercase tracking-wide py-5 ${
                    pathname === "/"
                      ? "text-primary-600 border-b-2 border-primary-600"
                      : "text-neutral-700 hover:text-primary-600"
                  }`}
                >
                  <Home size={16} />
                  <span>Home</span>
                </Link>
                
                {visibleLinks.map((link) => {
                  const isActive = pathname === link.path;

                  return (
                    <Link
                      key={link.path}
                      href={link.path}
                      className={`flex items-center gap-1.5 font-medium transition-colors text-sm uppercase tracking-wide py-5 ${
                        isActive
                          ? "text-primary-600 border-b-2 border-primary-600"
                          : "text-neutral-700 hover:text-primary-600"
                      }`}
                    >
                      <span>{link.englishName}</span>
                    </Link>
                  );
                })}

                {/* More Dropdown */}
                {hiddenLinks.length > 0 && (
                  <div 
                    className="relative group"
                    onMouseEnter={() => setIsMoreMenuOpen(true)}
                    onMouseLeave={() => setIsMoreMenuOpen(false)}
                  >
                    <button
                      className="flex items-center gap-1.5 font-medium text-neutral-700 hover:text-primary-600 transition-colors text-sm uppercase tracking-wide py-5 focus:outline-none"
                    >
                      <span>More</span>
                      <MoreHorizontal size={16} />
                    </button>

                    <AnimatePresence>
                      {isMoreMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute top-full right-0 w-48 bg-white border border-neutral-100 shadow-xl rounded-xl py-2 z-50 mt-[-10px]"
                        >
                          {hiddenLinks.map((link) => (
                            <Link
                              key={link.path}
                              href={link.path}
                              onClick={() => setIsMoreMenuOpen(false)}
                              className="block px-4 py-2 text-sm text-neutral-700 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                            >
                              {link.englishName}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <Link
                  href="/bookmarks"
                  className={`flex items-center gap-1.5 font-medium transition-colors text-sm uppercase tracking-wide py-5 ${
                    pathname === "/bookmarks"
                      ? "text-primary-600 border-b-2 border-primary-600"
                      : "text-neutral-700 hover:text-primary-600"
                  }`}
                >
                  <Bookmark size={16} />
                  <span>Bookmarks</span>
                </Link>

                <Link
                  href="/area_manager/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 active:bg-primary-800 rounded-md shadow-sm hover:shadow transition-all duration-200 ml-2.5 self-center uppercase tracking-wide"
                  title="Area Manager Login"
                >
                  <UserCheck size={14} />
                  <span>Area Manager</span>
                </Link>
              </div>
            </nav>

            {/* Search, Home (Mobile), and Mobile Toggle */}
            <div className="flex items-center space-x-1 sm:space-x-4">
              <button
                type="button"
                onClick={() => router.push("/")}
                className="lg:hidden p-2 text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded-full transition-colors focus:outline-none"
                aria-label="Home"
              >
                <Home size={20} />
              </button>

              <button
                type="button"
                onClick={() => router.push("/search")}
                className="p-2 sm:p-2.5 text-neutral-600 hover:text-primary-600 hover:bg-primary-50 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500"
                aria-label="Search"
              >
                <Search size={20} />
              </button>

              <button
                type="button"
                className="lg:hidden p-2 text-neutral-600 hover:text-primary-600 transition-colors focus:outline-none"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle menu"
              >
                <motion.div
                  initial={false}
                  animate={{ rotate: isMobileMenuOpen ? 90 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </motion.div>
              </button>
            </div>
          </div>
        </div>
      </motion.header>
    </>
  );
};

export default Header;
