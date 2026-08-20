"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { 
  FileText, 
  Image as ImageIcon, 
  Plus, 
  Calendar, 
  Eye, 
  Tags, 
  TrendingUp, 
  Clock,
  ExternalLink,
  ChevronRight,
  Edit
} from "lucide-react";
import { useArticles } from "@/hooks/useArticles";
import { useAdminAds } from "@/hooks/useAdvertisements";
import { useCategories } from "@/hooks/useCategories";
import { useAuth } from "@/contexts/AuthContext";
import { formatDate } from "@/utils/formatDate";
import { getCategoryLabel } from "@/utils/categoryLabel";
import { FormattedText } from "@/utils/textFormatter";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { articles, isLoading: articlesLoading } = useArticles({});
  const { activeAds, totalAds } = useAdminAds();
  const { categories } = useCategories();
  
  const totalCategories = Object.keys(categories || {}).length;
  const totalViews = articles.reduce((sum, article) => sum + (Number(article.views) || 0), 0);
  const formattedTotalViews =
    totalViews >= 1000
      ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(totalViews)
      : String(totalViews);

  const stats = [
    {
      title: "Articles",
      value: articles.length,
      label: "Published",
      icon: FileText,
      color: "from-blue-500 to-blue-600",
      link: "/admin/articles",
    },
    {
      title: "Categories",
      value: totalCategories,
      label: "Active sections",
      icon: Tags,
      color: "from-purple-500 to-purple-600",
      link: "/admin/categories",
    },
    {
      title: "Active Ads",
      value: activeAds,
      label: `of ${totalAds} total`,
      icon: ImageIcon,
      color: "from-green-500 to-green-600",
      link: "/admin/advertisements",
    },
    {
      title: "Total Reach",
      value: formattedTotalViews,
      label: "Page views",
      icon: Eye,
      color: "from-orange-500 to-orange-600",
      link: "/admin/articles",
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header with Greeting */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl font-bold text-neutral-900 mb-1">
              Welcome back, {user?.role || 'Admin'}
            </h1>
            <p className="text-neutral-500 flex items-center gap-2">
              <Clock size={14} />
              Today is {formatDate(new Date().toISOString(), 'full')}
            </p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <Link
              href="/admin/articles"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all shadow-sm font-medium"
            >
              <Plus size={18} />
              New Article
            </Link>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-neutral-700 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-all shadow-sm font-medium"
            >
              <ExternalLink size={18} />
              View Site
            </a>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group relative bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm hover:shadow-md transition-all overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.color} opacity-[0.03] -mr-8 -mt-8 rounded-full`} />
              
              <div className="relative z-10 flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-lg shadow-blue-500/20`}>
                  <stat.icon size={24} />
                </div>
                <Link href={stat.link} className="text-neutral-400 hover:text-primary-600 transition-colors">
                  <ChevronRight size={20} />
                </Link>
              </div>
              
              <div className="relative z-10">
                <p className="text-sm font-medium text-neutral-500 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-neutral-900">{stat.value}</p>
                <p className="text-xs text-neutral-400 mt-2 uppercase tracking-wider font-semibold">{stat.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Articles */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden"
          >
            <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
                <FileText className="text-primary-500" size={20} />
                Recent Articles
              </h2>
              <Link href="/admin/articles" className="text-sm text-primary-600 font-semibold hover:underline">
                View All
              </Link>
            </div>
            
            <div className="divide-y divide-neutral-100">
              {articlesLoading ? (
                <div className="p-12 text-center text-neutral-400">Loading your content...</div>
              ) : articles.slice(0, 5).map((article) => (
                <div
                  key={article.id}
                  className="flex items-center gap-4 p-4 hover:bg-neutral-50 transition-colors"
                >
                  <div className="w-16 h-16 rounded-lg bg-neutral-100 flex-shrink-0 overflow-hidden border border-neutral-100">
                    {article.image ? (
                      <img src={article.image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-300">
                        <FileText size={20} />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-neutral-900 truncate mb-1">
                      <FormattedText text={article.title} />
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {formatDate(article.date, 'short')}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-neutral-700">
                        <TrendingUp size={12} className="text-green-500" />
                        {article.views} views
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-600 font-medium">
                        {getCategoryLabel(article.category)}
                      </span>
                      {article.author && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold border border-purple-100">
                          By: {article.author}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <Link
                    href={`/admin/articles`}
                    className="p-2 text-neutral-400 hover:text-primary-600 transition-colors"
                  >
                    <Edit size={18} />
                  </Link>
                </div>
              ))}
              
              {articles.length === 0 && !articlesLoading && (
                <div className="p-12 text-center text-neutral-400">
                  <p className="mb-4">No articles published yet.</p>
                  <Link href="/admin/articles" className="text-primary-600 font-bold hover:underline">
                    Create your first article
                  </Link>
                </div>
              )}
            </div>
          </motion.div>

          {/* Side Content */}
          <div className="space-y-8">
            {/* Support/Links */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white rounded-2xl p-6 border border-neutral-200 shadow-sm"
            >
              <h3 className="font-bold text-neutral-900 mb-4">Quick Links</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Link href="/admin/categories" className="p-3 rounded-xl bg-neutral-50 text-neutral-700 hover:bg-primary-50 hover:text-primary-600 transition-all font-medium">
                  Categories
                </Link>
                <Link href="/admin/advertisements" className="p-3 rounded-xl bg-neutral-50 text-neutral-700 hover:bg-primary-50 hover:text-primary-600 transition-all font-medium">
                  Manage Ads
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
