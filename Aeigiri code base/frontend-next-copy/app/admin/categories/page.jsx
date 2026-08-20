"use client";

import Swal from 'sweetalert2'
import { useMemo, useState } from 'react'
import { Plus, Trash2, Tag, Edit, Save } from 'lucide-react'
import { API_BASE_URL } from '@/utils/apiBase'
import { useCategories } from '@/hooks/useCategories'
import { authFetch as adminFetch } from '@/contexts/AuthContext'

const defaultFormState = {
  slug: '',
  localName: '',
  englishName: '',
  color: '#6b7280',
  priority: '',
}

export default function CategoryManager() {
  const { categories, isLoading, error, refetch } = useCategories()
  const [formData, setFormData] = useState(defaultFormState)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  const categoryList = useMemo(
    () => Object.values(categories || {}).sort((left, right) => {
      // Sort by priority first (nulls last), then by slug
      const p1 = left.priority !== null && left.priority !== undefined ? left.priority : 9999;
      const p2 = right.priority !== null && right.priority !== undefined ? right.priority : 9999;
      if (p1 !== p2) return p1 - p2;
      return left.slug.localeCompare(right.slug);
    }),
    [categories],
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!formData.slug.trim()) {
      setFormError('Category slug is required.')
      return
    }

    setIsSaving(true)

    try {
      const isEditMode = isEditing
      const endpoint = isEditMode
        ? `${API_BASE_URL}/categories/${formData.slug}`
        : `${API_BASE_URL}/categories`
      const method = isEditMode ? 'PUT' : 'POST'

      const bodyPayload = {
        slug: formData.slug.trim(),
        localName: formData.localName.trim() || undefined,
        englishName: formData.englishName.trim() || undefined,
        color: formData.color.trim() || undefined,
        priority: formData.priority !== '' ? Number.parseInt(formData.priority, 10) : undefined,
      }

      const response = await adminFetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      })

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error || (isEditMode ? 'Failed to update category.' : 'Failed to create category.'))
      }

      setFormData(defaultFormState)
      setIsEditing(false)
      await refetch()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleEdit = (category) => {
    setFormData({
      slug: category.slug,
      localName: category.localName || '',
      englishName: category.englishName || '',
      color: category.color || '#6b7280',
      priority: category.priority !== null && category.priority !== undefined ? category.priority.toString() : '',
    })
    setIsEditing(true)
    setFormError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setFormData(defaultFormState)
    setIsEditing(false)
    setFormError('')
  }

  const handleDelete = async (slug) => {
    const result = await Swal.fire({
      title: 'Delete Category?',
      text: `Delete category "${slug}"?`,
      icon: 'warning',
      width: '350px',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      customClass: {
        popup: 'rounded-2xl p-4 text-sm shadow-2xl',
      },
    })

    if (!result.isConfirmed) return

    const response = await adminFetch(`${API_BASE_URL}/categories/${slug}`, {
      method: 'DELETE',
    })

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}))
      Swal.fire({
        title: 'Error!',
        text: payload?.error || 'Failed to delete category.',
        icon: 'error',
        width: '350px',
        customClass: {
          popup: 'rounded-2xl p-4 text-sm shadow-xl',
        },
      })
      return
    }

    await refetch()

    Swal.fire({
      title: 'Deleted!',
      text: 'Category deleted.',
      icon: 'success',
      width: '300px',
      timer: 1800,
      showConfirmButton: false,
      customClass: {
        popup: 'rounded-2xl p-4 text-sm shadow-xl',
      },
    })
  }

  return (
    <div className="min-h-screen bg-background p-3 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-2">Categories</h1>
          <p className="text-neutral-600">Create and manage article categories stored in PostgreSQL.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-6">
          <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-primary-100 p-4 sm:p-6 space-y-4 h-fit sticky top-6">
            <div className="flex items-center gap-2">
              {isEditing ? <Edit className="h-5 w-5 text-primary-600" /> : <Plus className="h-5 w-5 text-primary-600" />}
              <h2 className="text-lg font-semibold text-primary-900">{isEditing ? 'Edit Category' : 'Add Category'}</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(event) => setFormData((prev) => ({ ...prev, slug: event.target.value }))}
                placeholder="local-news"
                disabled={isEditing}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              {isEditing && <p className="text-xs text-gray-400 mt-1">Slug cannot be changed after creation.</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Local Name</label>
              <input
                type="text"
                value={formData.localName}
                onChange={(event) => setFormData((prev) => ({ ...prev, localName: event.target.value }))}
                placeholder="Local News"
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">English Name</label>
              <input
                type="text"
                value={formData.englishName}
                onChange={(event) => setFormData((prev) => ({ ...prev, englishName: event.target.value }))}
                placeholder="Local News"
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <input
                type="number"
                value={formData.priority}
                onChange={(event) => setFormData((prev) => ({ ...prev, priority: event.target.value }))}
                placeholder="0"
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              <p className="text-xs text-gray-400 mt-1">Lower numbers show first in the header.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={formData.color}
                  onChange={(event) => setFormData((prev) => ({ ...prev, color: event.target.value }))}
                  className="h-11 w-16 rounded-lg border border-gray-300 bg-white p-1"
                />
                <input
                  type="text"
                  value={formData.color}
                  onChange={(event) => setFormData((prev) => ({ ...prev, color: event.target.value }))}
                  className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {formError && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {isEditing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isSaving ? 'Saving...' : (isEditing ? 'Update Category' : 'Create Category')}
              </button>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="bg-white rounded-lg border border-primary-100 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-primary-600" />
                <h2 className="text-lg font-semibold text-primary-900">Existing Categories</h2>
              </div>
              <div className="text-sm text-neutral-500">
                {categoryList.length} categories
              </div>
            </div>

            {isLoading ? (
              <div className="text-sm text-neutral-500">Loading categories...</div>
            ) : error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                Failed to load categories.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {categoryList.map((category) => (
                  <div key={category.slug} className="rounded-lg border border-gray-200 p-4 flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color || '#6b7280' }} />
                        <h3 className="font-semibold text-gray-900 truncate">{category.localName || category.slug}</h3>
                        {category.priority !== null && category.priority !== undefined && (
                          <span className="bg-primary-50 text-primary-700 text-[10px] px-1.5 py-0.5 rounded border border-primary-100">
                            P: {category.priority}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">Slug: {category.slug}</p>
                      <p className="text-xs text-gray-500">English: {category.englishName || category.localName}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(category)}
                        className="inline-flex items-center justify-center rounded-lg border border-gray-200 px-3 py-2 text-gray-600 hover:bg-gray-50"
                        title="Edit category"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(category.slug)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50"
                        title="Delete category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
