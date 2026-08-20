"use client";

import Swal from "sweetalert2";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Calendar,
  Target,
  ExternalLink,
  Search,
  Filter,
  Upload,
  X,
} from "lucide-react";
import { useAdminAds } from "@/hooks/useAdvertisements";
import { useCategories } from "@/hooks/useCategories";
import Advertisement from "@/components/ads/Advertisement";
import { API_BASE_URL } from "@/utils/apiBase";
import { authFetch as adminFetch } from "@/contexts/AuthContext";

const DEFAULT_CATEGORY_OPTIONS = [
  { value: "state", label: "State" },
  { value: "national", label: "National" },
  { value: "world", label: "World" },
  { value: "sports", label: "Sports" },
  { value: "business", label: "Business" },
  { value: "tech", label: "Technology" },
  { value: "environment", label: "Environment" },
  { value: "health", label: "Health" },
  { value: "general", label: "General" },
];

const positionOptions = [
  { value: "content", label: "Content (Inline)" },
  { value: "sidebar", label: "Sidebar" },
  { value: "sidebar-sticky", label: "Sidebar (Sticky)" },
  { value: "article-header", label: "Article Header" },
  { value: "article-footer", label: "Article Footer" },
  { value: "home-top", label: "Home Top" },
  { value: "home-middle", label: "Home Middle" },
  { value: "home-bottom", label: "Home Bottom" },
  { value: "category-top", label: "Category Top" },
  { value: "global-top", label: "Global Top (Fixed)" },
];
const sizeOptions = ["banner", "medium", "large", "sidebar", "square"];
const labelOptions = ["Advertisement", "Sponsored", "Recommended"];

const defaultAdState = {
  title: "",
  type: "image",
  imageUrl: "",
  htmlContent: "",
  description: "",
  link: "",
  position: ["content"],
  size: ["medium"],
  adLabel: "Advertisement",
  isActive: true,
  startDate: new Date().toISOString().split("T")[0],
  endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0],
  targetCategories: [],
  priority: 1,
};

const isAdActive = (ad) => {
  if (!ad.isActive) return false;
  const now = new Date();
  const start = new Date(ad.startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(ad.endDate);
  end.setHours(23, 59, 59, 999);
  return now >= start && now <= end;
};

const uploadAdImageFile = async (file) => {
  const formData = new FormData();
  formData.append("image", file);

  const response = await adminFetch(`${API_BASE_URL}/uploads/ad-image`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.message || payload?.error || "Failed to upload image.");
  }

  const payload = await response.json();
  if (!payload?.url) {
    throw new Error("Upload succeeded but no image URL was returned.");
  }

  return payload.url;
};

const toggleInArray = (arr, value) =>
  arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

export default function AdvertisementManager() {
  const { ads, addAd, updateAd, deleteAd, toggleAdStatus } = useAdminAds();
  const { categories: categoryMap } = useCategories();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAd, setEditingAd] = useState(null);
  const [previewAd, setPreviewAd] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const categoryOptions = useMemo(() => {
    const dynamicOptions = Object.values(categoryMap || {})
      .sort((left, right) => String(left.slug).localeCompare(String(right.slug)))
      .map((category) => ({
        value: category.slug,
        label: category.localName || category.englishName || category.slug,
      }));

    return dynamicOptions.length > 0 ? dynamicOptions : DEFAULT_CATEGORY_OPTIONS;
  }, [categoryMap]);

  const filteredAds = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return ads
      .filter((ad) => {
        if (statusFilter === "active" && !isAdActive(ad)) return false;
        if (statusFilter === "inactive" && isAdActive(ad)) return false;
        if (typeFilter !== "all" && ad.type !== typeFilter) return false;

        if (!query) return true;

        const haystack = [
          ad.title,
          ad.description,
          ad.link,
          ad.type,
          ...(ad.targetCategories || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(query);
      })
      .sort((a, b) => Number(a.priority || 999) - Number(b.priority || 999));
  }, [ads, searchQuery, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAds.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = (safeCurrentPage - 1) * pageSize;
  const paginatedAds = filteredAds.slice(pageStart, pageStart + pageSize);
  const paginatedAdIds = paginatedAds.map((ad) => ad.id);
  const allCurrentPageSelected =
    paginatedAdIds.length > 0 && paginatedAdIds.every((id) => selectedIds.includes(id));

  const toggleSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectCurrentPage = () => {
    setSelectedIds((prev) => {
      if (allCurrentPageSelected) {
        return prev.filter((id) => !paginatedAdIds.includes(id));
      }

      const merged = [...prev, ...paginatedAdIds];
      return [...new Set(merged)];
    });
  };

  const runBulkAction = async (action) => {
    if (selectedIds.length === 0) return;

    if (action === "delete") {
      const result = await Swal.fire({
        title: `Delete ${selectedIds.length} Advertisement(s)?`,
        text: `Are you sure you want to delete ${selectedIds.length} selected advertisement(s)? This cannot be undone.`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#dc2626",
        cancelButtonColor: "#6b7280",
        confirmButtonText: "Yes, delete selected",
        cancelButtonText: "Cancel",
      });

      if (!result.isConfirmed) return;

      selectedIds.forEach((id) => deleteAd(id));
      setSelectedIds([]);

      Swal.fire({
        title: "Deleted!",
        text: `${selectedIds.length} advertisement(s) have been deleted.`,
        icon: "success",
        timer: 2000,
        showConfirmButton: false,
      });
      return;
    }
  };

  useEffect(() => {
    if (safeCurrentPage !== currentPage) {
      setCurrentPage(safeCurrentPage);
    }
  }, [safeCurrentPage, currentPage]);

  const AdForm = ({ ad, onSave, onCancel }) => {
    const [formData, setFormData] = useState(() => {
      if (!ad) return defaultAdState;
      return {
        ...ad,
        startDate: ad.startDate ? new Date(ad.startDate).toISOString().split('T')[0] : defaultAdState.startDate,
        endDate: ad.endDate ? new Date(ad.endDate).toISOString().split('T')[0] : defaultAdState.endDate,
      };
    });
    const [formError, setFormError] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    const handleImageUpload = async (file) => {
      if (!file || !file.type.startsWith("image/")) {
        setFormError("Please choose a valid image file.");
        return;
      }

      try {
        setFormError("");
        const imageUrl = await uploadAdImageFile(file);
        setFormData((prev) => ({ ...prev, imageUrl }));
      } catch (error) {
        setFormError(error.message || "Failed to upload image.");
      }
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (isSaving) return;

      if (formData.position.length === 0) {
        setFormError("Select at least one ad position.");
        return;
      }

      setIsSaving(true);
      try {
        await onSave({
          ...formData,
          priority: Number(formData.priority) || 1,
        });
      } finally {
        setIsSaving(false);
      }
    };

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4"
      >
        <div className="bg-white rounded-lg p-4 sm:p-6 max-w-3xl w-full max-h-[92dvh] overflow-y-auto">
          <div className="flex items-start justify-between mb-3">
            <h2 className="text-xl font-semibold">
              {ad ? "Edit Advertisement" : "Add New Advertisement"}
            </h2>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close"
              className="p-2 rounded-md text-gray-500 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="image">Image</option>
                  <option value="text">Text</option>
                  <option value="html">HTML</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ad Label
                </label>
                <select
                  value={formData.adLabel}
                  onChange={(e) =>
                    setFormData({ ...formData, adLabel: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  {labelOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority (1 = highest)
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                />
              </div>
            </div>

            {formData.type === "image" && (
              <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                <label className="block text-sm font-medium text-gray-700">
                  Image Upload
                </label>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Upload className="h-4 w-4" />
                  Use file upload or paste URL below.
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-600 file:px-3 file:py-2 file:text-white hover:file:bg-primary-700"
                />
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, imageUrl: e.target.value })
                  }
                  placeholder="Or paste image URL"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                {formData.imageUrl && (
                  <div className="space-y-2">
                    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                      <img
                        src={formData.imageUrl}
                        alt="Ad preview"
                        className="w-full h-40 object-cover"
                      />
                    </div>
                    <div className="text-[10px] text-gray-400 break-all font-mono p-1 bg-white rounded border border-gray-100">
                      URL: {formData.imageUrl}
                    </div>
                  </div>
                )}
              </div>
            )}

            {formData.type === "text" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows="4"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required={formData.type === "text"}
                />
              </div>
            )}

            {formData.type === "html" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  HTML Content
                </label>
                <textarea
                  value={formData.htmlContent}
                  onChange={(e) =>
                    setFormData({ ...formData, htmlContent: e.target.value })
                  }
                  rows="5"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required={formData.type === "html"}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target Link (Optional)
              </label>
              <input
                type="url"
                value={formData.link}
                onChange={(e) =>
                  setFormData({ ...formData, link: e.target.value })
                }
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad Positions
              </label>
              <div className="flex flex-wrap gap-2">
                {positionOptions.map((position) => (
                  <button
                    key={position.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        position: toggleInArray(prev.position, position.value),
                      }))
                    }
                    className={`px-3 py-1.5 text-xs rounded-full border ${
                      formData.position.includes(position.value)
                        ? "bg-primary-100 text-primary-900 border-primary-300"
                        : "bg-white text-gray-600 border-gray-300"
                    }`}
                  >
                    {position.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad Sizes
              </label>
              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        size: toggleInArray(prev.size, size),
                      }))
                    }
                    className={`px-3 py-1.5 text-xs rounded-full border ${
                      formData.size.includes(size)
                        ? "bg-primary-100 text-primary-900 border-primary-300"
                        : "bg-white text-gray-600 border-gray-300"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Categories (Optional)
              </label>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map((category) => (
                  <button
                    key={category.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        targetCategories: toggleInArray(
                          prev.targetCategories,
                          category.value,
                        ),
                      }))
                    }
                    className={`px-3 py-1.5 text-xs rounded-full border ${
                      formData.targetCategories.includes(category.value)
                        ? "bg-primary-100 text-primary-900 border-primary-300"
                        : "bg-white text-gray-600 border-gray-300"
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <label className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      isActive: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 transition-colors"
                />
                <div className="ml-3">
                   <span className="block text-sm font-medium text-gray-700">Active</span>
                   <span className="block text-xs text-gray-500">Manually enable or disable this ad entirely.</span>
                </div>
              </label>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? "Saving..." : `${ad ? "Update" : "Create"} Advertisement`}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-background p-3 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-2">
              Advertisement Manager
            </h1>
            <p className="text-neutral-600">
              Manage ad campaigns with search, filters, and direct editing.
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center justify-center px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Advertisement
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 border border-primary-100">
            <div className="flex items-center">
              <div className="p-2 bg-primary-100 rounded-lg">
                <Eye className="h-6 w-6 text-primary-700" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-neutral-600">Active Ads</p>
                <p className="text-2xl font-semibold text-primary-900">
                  {ads.filter((ad) => isAdActive(ad)).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-primary-100">
            <div className="flex items-center">
              <div className="p-2 bg-primary-50 rounded-lg">
                <EyeOff className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-neutral-600">Inactive Ads</p>
                <p className="text-2xl font-semibold text-primary-900">
                  {ads.filter((ad) => !isAdActive(ad)).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-6 border border-primary-100">
            <div className="flex items-center">
              <div className="p-2 bg-primary-50 rounded-lg">
                <Target className="h-6 w-6 text-primary-700" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-neutral-600">Total Ads</p>
                <p className="text-2xl font-semibold text-primary-900">
                  {ads.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-primary-100 p-4 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="lg:col-span-2">
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Search Ads
              </label>
              <div className="relative">
                <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, type, category, or link"
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Type
              </label>
              <div className="relative">
                <Filter className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="all">All types</option>
                  <option value="image">Image</option>
                  <option value="text">Text</option>
                  <option value="html">HTML</option>
                </select>
              </div>
            </div>
          </div>
          <div className="text-sm text-gray-500 mt-3">
            Showing {filteredAds.length} of {ads.length} advertisements
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectCurrentPage}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-300"
            >
              {allCurrentPageSelected ? "Unselect page" : "Select page"}
            </button>
            <button
              type="button"
              onClick={() => runBulkAction("delete")}
              disabled={selectedIds.length === 0}
              className="px-3 py-1.5 text-sm rounded-lg border border-red-300 text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Delete selected
            </button>
            <span className="text-xs text-gray-500">{selectedIds.length} selected</span>
          </div>
        </div>

        <div className="md:hidden space-y-3 mb-6">
          {paginatedAds.map((ad) => (
            <div key={ad.id} className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-500 mb-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(ad.id)}
                      onChange={() => toggleSelection(ad.id)}
                    />
                    Select
                  </label>
                  <h3 className="font-semibold text-gray-900 truncate">{ad.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">ID: {ad.id}</p>
                  <p className="text-xs text-gray-500 mt-1 capitalize">Type: {ad.type}</p>
                  <p className="text-xs text-gray-500 mt-1">Priority: {ad.priority || 1}</p>
                </div>
                <span
                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    isAdActive(ad) ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                  }`}
                >
                  {isAdActive(ad) ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="mt-3 text-xs text-gray-600">
                <div>
                  {new Date(ad.startDate).toLocaleDateString()} - {new Date(ad.endDate).toLocaleDateString()}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2">
                <button
                  onClick={() => setPreviewAd(ad)}
                  className="tap-target inline-flex items-center justify-center rounded-lg border border-gray-200 text-primary-600"
                  title="Preview"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setEditingAd(ad)}
                  className="tap-target inline-flex items-center justify-center rounded-lg border border-gray-200 text-primary-600"
                  title="Edit"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => deleteAd(ad.id)}
                  className="tap-target inline-flex items-center justify-center rounded-lg border border-gray-200 text-red-600"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-primary-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Advertisement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Period
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedAds.map((ad) => (
                  <tr key={ad.id} className="hover:bg-primary-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(ad.id)}
                          onChange={() => toggleSelection(ad.id)}
                          className="mr-3"
                        />
                        <div className="h-12 w-16 bg-primary-50 rounded overflow-hidden mr-4">
                          {ad.type === "image" && ad.imageUrl ? (
                            <img src={ad.imageUrl} alt={ad.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs text-gray-500">
                              {ad.type}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-primary-900">{ad.title}</div>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-xs px-1.5 py-0.5 bg-neutral-100 text-neutral-600 rounded font-medium border border-neutral-200">
                              {ad.adLabel}
                            </span>
                            {ad.targetCategories && ad.targetCategories.length > 0 ? (
                              ad.targetCategories.map(cat => (
                                <span key={cat} className="text-[10px] px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded-full border border-primary-100 capitalize">
                                  {cat}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-50 text-gray-400 rounded-full border border-gray-100">
                                Global
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">ID: {ad.id} | Priority: {ad.priority || 1}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          isAdActive(ad) ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}
                      >
                        {isAdActive(ad) ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(ad.startDate).toLocaleDateString()} - {new Date(ad.endDate).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                      {ad.type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => setPreviewAd(ad)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Preview"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEditingAd(ad)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteAd(ad.id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {ad.link && (
                        <a
                          href={ad.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:text-primary-900"
                          title="Visit Link"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {filteredAds.length > pageSize && (
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-sm text-gray-600">
              Page {safeCurrentPage} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safeCurrentPage === 1}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {showAddForm && (
          <AdForm
            onSave={async (adData) => {
              await addAd(adData);
              setShowAddForm(false);
            }}
            onCancel={() => setShowAddForm(false)}
          />
        )}

        {editingAd && (
          <AdForm
            ad={editingAd}
            onSave={async (adData) => {
              await updateAd(editingAd.id, adData);
              setEditingAd(null);
            }}
            onCancel={() => setEditingAd(null)}
          />
        )}

        {previewAd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4"
            onClick={() => setPreviewAd(null)}
          >
            <div
              className="bg-white rounded-lg p-4 sm:p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-xl font-semibold mb-4">Advertisement Preview</h2>
              <Advertisement ad={previewAd} size="medium" />
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setPreviewAd(null)}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
