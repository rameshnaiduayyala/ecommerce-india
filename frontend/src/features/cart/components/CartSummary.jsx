import React from "react";
import { formatPrice } from "../../../utils/formatters.js";
import { Lock } from "lucide-react";
import { CartOrderSummary } from "./CartOrderSummary.jsx";
import { CartCoupon } from "./CartCoupon.jsx";
import { CartTrustBadges } from "./CartTrustBadges.jsx";

export function CartSummary({
  // totals
  selectedCount,
  selectedSubtotal,
  totalSavings,
  finalTotal,
  // coupon
  couponCode,
  setCouponCode,
  appliedCoupon,
  couponDiscount,
  couponError,
  onApplyCoupon,
  onRemoveCoupon,
  // misc
  country,
  hasSelectedOutOfStock,
  onProceedToCheckout,
  onClearCart,
}) {
  return (
    <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
      {/* ── Main checkout card ─────────────────────────────────────── */}
      <div className="space-y-4 rounded-[26px] border border-[#dcecef] bg-white p-5 shadow-[0_12px_32px_rgba(7,91,115,.07)]">
        {/* Grand total */}
        <div>
          <div className="flex items-baseline justify-between text-base font-normal text-gray-900">
            <span className="font-semibold text-gray-800">
              Subtotal ({selectedCount} {selectedCount === 1 ? "item" : "items"}):
            </span>
            <span className="text-2xl font-black text-[#c84b42]">
              {formatPrice(finalTotal, country.currency, country.symbol)}
            </span>
          </div>
          {appliedCoupon && (
            <div className="flex justify-between text-xs text-[#067d62] font-bold mt-1">
              <span>Coupon ({appliedCoupon.code})</span>
              <span>− {formatPrice(couponDiscount, country.currency, country.symbol)}</span>
            </div>
          )}
        </div>

        {/* Checkout CTA */}
        <button
          type="button"
          onClick={onProceedToCheckout}
          disabled={selectedCount === 0 || hasSelectedOutOfStock}
          className={`w-full py-3 px-4 rounded-full font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer ${
            selectedCount > 0 && !hasSelectedOutOfStock
              ? "bg-[#075b73] text-white hover:bg-[#0b9db2] active:scale-[0.99]"
              : "bg-gray-200 text-gray-400 border-gray-200 cursor-not-allowed"
          }`}
        >
          <Lock className="w-4 h-4 text-gray-800" />
          <span>
            {hasSelectedOutOfStock
              ? "Cannot Proceed (Items Out of Stock)"
              : `Proceed to Checkout (${selectedCount} items)`}
          </span>
        </button>

        {/* Price breakdown */}
        <CartOrderSummary
          selectedCount={selectedCount}
          selectedSubtotal={selectedSubtotal}
          totalSavings={totalSavings}
          appliedCoupon={appliedCoupon}
          couponDiscount={couponDiscount}
          country={country}
        />

        {/* Coupon */}
        <CartCoupon
          couponCode={couponCode}
          setCouponCode={setCouponCode}
          appliedCoupon={appliedCoupon}
          couponError={couponError}
          onApplyCoupon={onApplyCoupon}
          onRemoveCoupon={onRemoveCoupon}
        />
      </div>

      {/* ── Trust badges ───────────────────────────────────────────── */}
      <CartTrustBadges />

      {/* ── Clear cart ─────────────────────────────────────────────── */}
      <div className="text-center">
        <button
          type="button"
          onClick={onClearCart}
          className="cursor-pointer text-xs font-medium text-[#c84b42] hover:underline"
        >
          Empty Entire Cart
        </button>
      </div>
    </div>
  );
}
