import React from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../../../utils/formatters.js";
import { Sparkles, Gift, Minus, Plus, Share2 } from "lucide-react";

export function CartItemCard({
  item,
  isSelected,
  isGift,
  country,
  onToggleSelect,
  onToggleGift,
  onQuantityChange,
  onRemove,
  onSaveForLater,
  onShare,
}) {
  const unitPrice = Number(item.price || item.unitPrice || 499);
  const mrp = Number(item.mrp || Math.round(unitPrice * 1.35));
  const itemDiscount = mrp > unitPrice ? Math.round(((mrp - unitPrice) / mrp) * 100) : 15;

  return (
    <div
        className={`flex flex-col gap-4 border-b border-[#e7f1f2] py-5 transition-colors sm:flex-row ${!isSelected ? "bg-[#f8fdfd] opacity-60 -mx-4 px-4 sm:-mx-6 sm:px-6" : ""
        }`}
    >
      {/* Checkbox */}
      <div className="pt-1 flex items-start">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(item.id)}
          className="w-4 h-4 rounded border-gray-300 text-[#007185] focus:ring-[#007185] cursor-pointer"
          aria-label={`Select ${item.name}`}
        />
      </div>

      {/* Product Thumbnail */}
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#dcecef] bg-[#eefafa] sm:h-28 sm:w-28">
        <img
          src={item.image || "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=80"}
          alt={item.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* Product Details & Action Bar */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          {/* Title & Mobile Price */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#12313b] hover:text-[#075b73] sm:text-base">
              <Link to={`/products/${item.slug || item.id}`}>
                {item.name || item.productName}
              </Link>
            </h3>
            <div className="text-right sm:hidden shrink-0">
              <div className="text-base font-black text-[#c84b42]">
                {formatPrice(unitPrice, country.currency, country.symbol)}
              </div>
            </div>
          </div>

          {/* Stock & Shipping Badge */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            {item.maxStock !== undefined && item.maxStock <= 0 ? (
              <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                Out of Stock / Sold Out
              </span>
            ) : (
              <>
                <span className="font-semibold text-[#3b8b4b]">
                  {item.maxStock ? `In stock (${item.maxStock} available)` : "In stock"}
                </span>
                {/* <span className="text-gray-300">|</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#007185] bg-[#EBF7FD] px-2 py-0.5 rounded text-[11px]">
                  <Sparkles className="w-3 h-3 text-[#FF9900]" /> Express Shipping
                </span> */}
              </>
            )}
          </div>

          {item.specs && (
            <p className="text-xs text-text-secondary mt-1 line-clamp-1">{item.specs}</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs pt-2 border-t border-gray-100">
          <div className="flex items-center overflow-hidden rounded-full border border-[#b8d9df] bg-white shadow-2xs">
            <button
              type="button"
              onClick={() => onQuantityChange(item.id, item.quantity - 1)}
              className="cursor-pointer px-2 py-1.5 text-[#075b73] transition-colors hover:bg-[#e7f8fa]"
              title="Decrease"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-8 select-none text-center text-xs font-black text-[#12313b]">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(item.id, item.quantity + 1)}
              className="cursor-pointer px-2 py-1.5 text-[#075b73] transition-colors hover:bg-[#e7f8fa]"
              title="Increase"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <span className="text-gray-300">|</span>

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="cursor-pointer font-medium text-[#075b73] hover:text-[#c84b42] hover:underline"
          >
            Delete
          </button>

          <span className="text-gray-300">|</span>

          <button
            type="button"
            onClick={() => onSaveForLater(item.id)}
            className="cursor-pointer font-medium text-[#075b73] hover:text-[#c84b42] hover:underline"
          >
            Save for later
          </button>

          <span className="text-gray-300">|</span>

          <button
            type="button"
            onClick={() => onShare(item)}
            className="flex cursor-pointer items-center gap-1 font-medium text-[#075b73] hover:text-[#c84b42] hover:underline"
          >
            <Share2 className="w-3 h-3" /> Share
          </button>
        </div>
      </div>

      {/* Desktop Price */}
      <div className="hidden sm:block text-right shrink-0">
        <div className="text-lg font-black text-[#c84b42]">
          {formatPrice(unitPrice, country.currency, country.symbol)}
        </div>
        {mrp > unitPrice && (
          <div className="space-y-0.5">
            <div className="text-xs text-text-muted line-through">
              M.R.P.: {formatPrice(mrp, country.currency, country.symbol)}
            </div>
            <span className="inline-block text-[11px] font-bold text-[#B12704] bg-red-50 px-1.5 py-0.5 rounded">
              {itemDiscount}% off
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
