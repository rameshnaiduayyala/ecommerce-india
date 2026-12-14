import React from "react";
import { SEO } from "../../../components/common/SEO.jsx";
import { useCartPage } from "../hooks/useCartPage.js";
import { useCartCoupon } from "../hooks/useCartCoupon.js";
import {
  CartSkeleton,
  CartItemList,
  CartSummary,
  SavedForLaterList,
  EmptyCartView,
} from "../components/index.js";

export function CartPage() {
  const page = useCartPage();
  const coupon = useCartCoupon(page.selectedSubtotal);

  const finalTotal = Math.max(
    0,
    page.selectedSubtotal - coupon.couponDiscount
  );

  // ── Guards ──────────────────────────────────────────────────────────────────
  if (page.isLoading && page.isEmpty) return <CartSkeleton />;

  if (page.isEmpty && page.savedItems.length === 0) {
    return (
      <EmptyCartView
        recommendedProducts={page.recommendedProducts}
        country={page.country}
        onAddToCart={page.handleAddRecommended}
      />
    );
  }

  // ── Main layout ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#fffdf5] px-4 py-8 sm:px-6 lg:px-8">
      <SEO
        title={`Your Bag (${page.cart.items.length} items) | Aha Konaseema`}
        description="Review your Aha Konaseema sweets and Putharekulu order before secure checkout."
        noindex={true}
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* ── Left column ── */}
        <div className="lg:col-span-8 space-y-6">
          <CartItemList
            items={page.cart.items}
            selectedIds={page.selectedIds}
            giftOptions={page.giftOptions}
            country={page.country}
            allSelected={page.allSelected}
            selectedCount={page.selectedCount}
            selectedSubtotal={page.selectedSubtotal}
            onToggleSelectAll={page.toggleSelectAll}
            onToggleSelectItem={page.toggleSelectItem}
            onToggleGift={page.toggleGift}
            onQuantityChange={page.handleQuantity}
            onRemove={page.handleRemove}
            onSaveForLater={page.handleSaveForLater}
            onShare={page.handleShare}
          />

          <SavedForLaterList
            savedItems={page.savedItems}
            country={page.country}
            onMoveToCart={page.handleMoveToCart}
            onRemoveSaved={page.handleRemoveSaved}
          />
        </div>

        {/* ── Right column ── */}
        <CartSummary
          selectedCount={page.selectedCount}
          selectedSubtotal={page.selectedSubtotal}
          totalSavings={page.totalSavings}
          finalTotal={finalTotal}
          couponCode={coupon.couponCode}
          setCouponCode={coupon.setCouponCode}
          appliedCoupon={coupon.appliedCoupon}
          couponDiscount={coupon.couponDiscount}
          couponError={coupon.couponError}
          onApplyCoupon={coupon.handleApplyCoupon}
          onRemoveCoupon={coupon.removeCoupon}
          country={page.country}
          hasSelectedOutOfStock={page.hasSelectedOutOfStock}
          onProceedToCheckout={page.handleProceedToCheckout}
          onClearCart={page.clearLocalCart}
        />
      </div>
    </div>
  );
}
