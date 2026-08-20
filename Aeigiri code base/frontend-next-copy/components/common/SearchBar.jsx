"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { motion } from "framer-motion";

const SearchBar = ({ onSearch, placeholder = "Search news..." }) => {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const router = useRouter();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      onSearch?.();
    }
  };

  const handleClear = () => {
    setQuery("");
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full min-w-0">
      <div
        className={`relative transition-all duration-200 ${
          isFocused ? "sm:scale-[1.02]" : "scale-100"
        }`}
      >
        <Search
          size={18}
          className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 transition-colors"
        />

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={`w-full pl-10 pr-10 py-2 text-sm border rounded-lg transition-all duration-200 ${
            isFocused
              ? "border-primary-300 ring-2 ring-primary-100 bg-white"
              : "border-neutral-300 bg-neutral-50 hover:bg-white hover:border-neutral-400"
          } focus:outline-none`}
          style={{ minWidth: "0px" }}
        />

        {query && (
          <motion.button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
          >
            <X size={16} />
          </motion.button>
        )}
      </div>

      {/* Search suggestions - can be enhanced later */}
      {isFocused && query.length > 2 && (
        <motion.div
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg z-50"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="p-2 text-sm text-neutral-500">
            Searching for "{query}"...
          </div>
        </motion.div>
      )}
    </form>
  );
};

export default SearchBar;
