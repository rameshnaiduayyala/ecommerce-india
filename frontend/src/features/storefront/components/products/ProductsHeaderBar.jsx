import React from "react";
import { SlidersHorizontal, Grid3X3, LayoutGrid, X } from "lucide-react";

export function ProductsHeaderBar({
  title,
  itemCount,
  country,
  currentCategory,
  activeCategoryName,
  currentSearch,
  inStockOnly,
  setInStockOnly,
  sortBy,
  setSortBy,
  gridCols,
  setGridCols,
  onClearCategory,
  onClearSearch,
  onClearAll,
}) {
  const hasActiveFilters = Boolean(currentCategory || currentSearch || inStockOnly);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#dcecef] bg-white p-5 shadow-[0_8px_24px_rgba(7,91,115,.05)]">
      {/* Active Results Count & Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <h1 className="text-lg font-black tracking-tight text-[#12313b] sm:text-xl">
          {title}
        </h1>
        <span className="text-slate-300">•</span>
        <span className="text-[#78959b]">
          Showing <strong className="text-[#12313b]">{itemCount}</strong> items
        </span>
        <span className="text-slate-300 hidden sm:inline">•</span>
        <span className="hidden text-[#78959b] sm:inline">
          Prices in{" "}
          <strong className="text-[#075b73]">
            {country?.flag} {country?.currency} ({country?.symbol})
          </strong>
        </span>

        {/* Active filter badges */}
        {hasActiveFilters && (
          <div className="flex items-center gap-1.5 ml-2">
            {currentCategory && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f8fa] px-2.5 py-1 text-[11px] font-semibold text-[#075b73]">
                <span>{activeCategoryName || "Category"}</span>
                <button
                  onClick={onClearCategory}
                  className="hover:text-[#064027] cursor-pointer"
                  title="Remove filter"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {currentSearch && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f8fa] px-2.5 py-1 text-[11px] font-semibold text-[#075b73]">
                <span>"{currentSearch}"</span>
                <button
                  onClick={onClearSearch}
                  className="hover:text-[#064027] cursor-pointer"
                  title="Remove search"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

          </div>
        )}
      </div>

      {/* Controls: In Stock Toggle, Sort, Grid View Switcher */}
      <div className="flex items-center gap-3 ml-auto">
        {/* In Stock Toggle */}
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#dcecef] bg-[#f8fdfd] px-3 py-1.5 text-xs font-semibold text-[#3d6872] hover:bg-[#e7f8fa]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-3.5 w-3.5 cursor-pointer rounded text-[#075b73] focus:ring-[#0b9db2]"
          />
          <span className="hidden sm:inline">In Stock Only</span>
          <span className="sm:hidden">In Stock</span>
        </label>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-1.5 rounded-full border border-[#dcecef] bg-[#f8fdfd] px-3 py-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#78959b]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="cursor-pointer border-none bg-transparent text-xs font-semibold text-[#12313b] focus:outline-none"
          >
            <option value="popular">Most Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {/* Grid Layout Switcher (Desktop) */}
        <div className="hidden items-center gap-1 rounded-full border border-[#dcecef] bg-[#f8fdfd] p-1 sm:flex">
          <button
            onClick={() => setGridCols("standard")}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              gridCols === "standard"
                ? "bg-[#075b73] text-white"
                : "text-[#78959b] hover:text-[#12313b]"
            }`}
            title="3-Column View"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setGridCols("compact")}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              gridCols === "compact"
                ? "bg-[#075b73] text-white"
                : "text-[#78959b] hover:text-[#12313b]"
            }`}
            title="4-Column View"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
