import React from "react";
import { formatPrice } from "@/utils/formatters.js";

export function VariantSelector({
  variants = [],
  selectedVariantId,
  onSelectVariant,
  country = { code: "IN", currency: "INR", symbol: "₹" },
  baseFallbackPrice = 0,
}) {
  if (!variants || variants.length === 0) return null;

  const selectedVariantObj =
    variants.find((v) => v.id === selectedVariantId) || variants[0];

  const getVariantLabel = (v) => {
    if (!v) return "Option";
    if (v.name) return v.name;
    if (v.variant_name) return v.variant_name;
    if (v.attributes && typeof v.attributes === "object") {
      const vals = Object.values(v.attributes).filter(Boolean);
      if (vals.length > 0) return vals.join(" / ");
    }
    return "Standard";
  };

  return (
    <div className="pt-2 pb-1 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-gray-800">
          Select Option / Size:
        </span>
        <span className="text-[11px] font-semibold text-emerald-700">
          {selectedVariantObj ? getVariantLabel(selectedVariantObj) : "Standard"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => {
          const isSelected = (selectedVariantObj?.id || variants[0]?.id) === v.id;

          // 1 Price for India
          const vPrice = v.price ?? baseFallbackPrice ?? 0;
          const vStock = v.stock_quantity ?? v.stock ?? 0;

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVariant(v.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-start gap-0.5 ${
                isSelected
                  ? "bg-emerald-50/80 border-[#003D2B] text-[#003D2B] ring-2 ring-[#003D2B]/20"
                  : "bg-white border-gray-200 text-gray-700 hover:border-gray-400"
              }`}
            >
              <span>{getVariantLabel(v)}</span>
              <span className="text-[10px] font-normal text-gray-500">
                {formatPrice(vPrice, country.currency, country.symbol)}{" "}
                {vStock > 0 ? `• ${vStock} left` : "• Out of stock"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default VariantSelector;
