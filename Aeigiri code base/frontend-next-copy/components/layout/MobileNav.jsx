"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Home,
  MapPin,
  Search,
  Bookmark,
  ChevronRight,
  UserCheck,
} from "lucide-react";
import Logo from "@/components/common/Logo";
import { useCategories } from "@/hooks/useCategories";

const MobileNav = ({ onClose }) => {
  const { categories } = useCategories();

  const dynamicCategories = Object.values(categories || {})
    .sort((a, b) => String(a.slug).localeCompare(String(b.slug)))
    .map(cat => ({
      localName: cat.localName || cat.slug,
      englishName: cat.englishName || cat.slug,
      path: `/category/${cat.slug}`,
      icon: MapPin,
    }));

  const mainLinks = [
    { localName: "News", englishName: "Home", path: "/", icon: Home },
    ...dynamicCategories,
    { localName: "Search", englishName: "Search", path: "/search", icon: Search },
    { localName: "Bookmarks", englishName: "Bookmarks", path: "/bookmarks", icon: Bookmark },
    { localName: "Area Manager", englishName: "Area Manager", path: "/area_manager/login", icon: UserCheck },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.3,
        staggerChildren: 0.1,
      },
    },
    exit: {
      opacity: 0,
      transition: {
        duration: 0.2,
      },
    },
  };

  const menuVariants = {
    hidden: { x: "-100%" },
    visible: {
      x: 0,
      transition: {
        type: "tween",
        duration: 0.3,
      },
    },
    exit: {
      x: "-100%",
      transition: {
        type: "tween",
        duration: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { x: -20, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: {
        duration: 0.3,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="fixed inset-0 z-50 lg:hidden"
    >
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-black"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Menu Panel */}
      <motion.div
        variants={menuVariants}
        className="relative w-80 max-w-[92vw] h-full bg-white shadow-xl overflow-y-auto safe-area-top safe-area-bottom"
      >
        <div className="p-6">
          {/* Header */}
          <motion.div
            variants={itemVariants}
            className="flex items-center justify-between mb-8"
          >
            <Logo className="max-w-[100px]" />
            <div className="w-8 h-1 bg-primary-500 rounded-full"></div>
          </motion.div>

          {/* Main Navigation */}
          <motion.nav variants={itemVariants} className="mb-8">
            <div className="space-y-1">
              {mainLinks.map((link) => {
                const IconComponent = link.icon || ChevronRight;
                return (
                  <Link
                    key={link.path}
                    href={link.path}
                    onClick={onClose}
                    className="flex items-center space-x-4 px-4 py-3 text-neutral-700 hover:bg-primary-50 hover:text-primary-700 rounded-lg transition-all duration-200 group"
                  >
                    <IconComponent
                      size={20}
                      className="text-neutral-500 group-hover:text-primary-500 transition-colors"
                    />
                    <div>
                      <span className="font-medium">{link.localName}</span>
                      <span className="text-xs text-neutral-500 block">
                        {link.englishName}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.nav>

          {/* Divider */}
          <motion.div
            variants={itemVariants}
            className="border-t border-neutral-200 my-6"
          />

          {/* Footer */}
          <motion.div
            variants={itemVariants}
            className="mt-8 pt-6 border-t border-neutral-200"
          >
            <div className="text-center">
              <p className="text-xs text-neutral-500 mb-2">Download App</p>
              <div className="flex justify-center space-x-3">
                <a
                  href="#"
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  App Store
                </a>
                <span className="text-neutral-300">|</span>
                <a
                  href="#"
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  Play Store
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default MobileNav;
