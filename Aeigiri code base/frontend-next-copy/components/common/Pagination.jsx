"use client";

import React from "react";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }).map((_, i) => i + 1);

  return (
    <nav className="mt-8 flex items-center justify-center space-x-1 sm:space-x-2 flex-wrap gap-2" aria-label="Pagination">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="px-2 sm:px-3 py-1 sm:py-2 rounded border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        aria-label="Previous page"
      >
        ‹
      </button>

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`px-2 sm:px-3 py-1 sm:py-2 rounded border text-sm font-medium transition-colors ${p === currentPage ? "bg-primary-600 text-white border-primary-600" : "bg-white border-neutral-200 hover:bg-neutral-50"}`}
          aria-current={p === currentPage ? "page" : undefined}
        >
          {p}
        </button>
      ))}

      <button
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="px-2 sm:px-3 py-1 sm:py-2 rounded border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        aria-label="Next page"
      >
        ›
      </button>
    </nav>
  );
};

export default Pagination;
