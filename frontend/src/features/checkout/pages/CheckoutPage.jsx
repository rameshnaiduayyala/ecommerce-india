import React, { lazy, Suspense } from "react";
import { Lock } from "lucide-react";
import { SEO } from "../../../components/common/SEO.jsx";
import { Badge } from "../../../components/ui/Badge.jsx";
import { AuthModal } from "../../../components/auth/AuthModal.jsx";
import { useCheckout } from "../hooks/useCheckout.js";
import { CheckoutAddressForm } from "../components/CheckoutAddressForm.jsx";
import { CheckoutShippingSelector } from "../components/CheckoutShippingSelector.jsx";
import { CheckoutOrderSummary } from "../components/CheckoutOrderSummary.jsx";

const StripePaymentModal = lazy(() =>
  import("../components/StripePaymentModal.jsx").then((m) => ({
    default: m.StripePaymentModal || m.default,
  }))
);


export function CheckoutPage() {
  const checkout = useCheckout();

  return (
    <div className="min-h-screen bg-[#fffdf5] px-4 py-8 sm:px-6 lg:px-8">
      <SEO
        title="Secure Checkout | Aha Konaseema"
        description="Complete your Aha Konaseema sweets order securely with Razorpay."
        noindex={true}
      />

      {/* ── Page header ───────────────────────────────────────────── */}
      <div className="mx-auto flex max-w-7xl items-center justify-between border-b border-[#dcecef] pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#12313b]">Complete your order</h1>
          <p className="mt-0.5 text-xs text-[#78959b]">
            🇮🇳 Shipping across India · Pay securely in INR
          </p>
        </div>
        <Badge variant="brand" size="md" className="flex items-center gap-1">
          <Lock className="w-3.5 h-3.5" /> 256-bit Encrypted
        </Badge>
      </div>

      {/* ── Two-column layout ─────────────────────────────────────── */}
      <form onSubmit={checkout.handleSubmit} className="mx-auto grid max-w-7xl grid-cols-1 gap-8 pt-8 lg:grid-cols-3">

        {/* Left: Shipping Address & Carrier Options */}
        <div className="lg:col-span-2 space-y-6">
          <CheckoutAddressForm
            formData={checkout.formData}
            setField={checkout.setField}
            country={checkout.country}
            addressValidation={checkout.addressValidation}
            onApplyNormalizedAddress={checkout.applyNormalizedAddress}
            savedAddresses={checkout.savedAddresses}
            selectedAddressId={checkout.selectedAddressId}
            onSelectSavedAddress={checkout.selectSavedAddress}
            saveAddressToProfile={checkout.saveAddressToProfile}
            onToggleSaveAddress={checkout.setSaveAddressToProfile}
            isAuthenticated={checkout.isAuthenticated}
          />

          {/* Shippo Live Carrier Shipping Selection */}
          <CheckoutShippingSelector
            shippingRates={checkout.shippingRates}
            selectedRateId={checkout.selectedRate?.id}
            onSelectRate={checkout.setSelectedRate}
            isLoadingRates={checkout.isLoadingRates}
            addressValidation={checkout.addressValidation}
            originWarehouse={checkout.originWarehouse}
            freeShippingEligible={checkout.freeShippingEligible}
            currencySymbol={checkout.country.symbol || "$"}
            onRefreshRates={checkout.recalculateRates}
          />

          {/* Secure Payment Assurance */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#dcecef] bg-[#f8fdfd] p-4 text-xs">
            <div className="flex items-center gap-2.5 text-slate-700">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e7f8fa] text-[#075b73]">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#12313b]">Secure Payment with Razorpay</p>
                <p className="text-[11px] text-[#78959b]">
                  Instant UPI (Google Pay, PhonePe, Paytm), RuPay / Debit & Credit Cards, NetBanking, and Wallets.
                </p>
              </div>
            </div>
            <span className="font-extrabold text-[10px] text-slate-400 uppercase tracking-widest shrink-0 hidden sm:block">
              256-Bit SSL
            </span>
          </div>
        </div>

        {/* Right: Order summary + CTA */}
        <CheckoutOrderSummary
          cart={checkout.cart}
          subtotal={checkout.subtotal}
          taxAmount={checkout.taxAmount}
          taxData={checkout.taxData}
          isCalculatingTax={checkout.isCalculatingTax}
          isTaxReady={checkout.isTaxReady}
          shipping={checkout.shipping}
          selectedRate={checkout.selectedRate}
          isLoadingRates={checkout.isLoadingRates}
          isShippingReady={checkout.isShippingReady}
          grandTotal={checkout.grandTotal}
          country={checkout.country}
          loading={checkout.loading}
          canPlaceOrder={checkout.canPlaceOrder}
          disabledReason={checkout.disabledReason}
        />
      </form>

      {/* Stripe Payment Element Modal (Lazy loaded when opened) */}
      {checkout.isStripeModalOpen && (
        <Suspense fallback={null}>
          <StripePaymentModal
            isOpen={checkout.isStripeModalOpen}
            onClose={checkout.closeStripeModal}
            clientSecret={checkout.stripeSession?.clientSecret}
            publishableKey={checkout.stripeSession?.publishableKey}
            order={checkout.stripeSession?.order}
            amount={checkout.stripeSession?.amount}
            currency={checkout.stripeSession?.currency}
            symbol={checkout.stripeSession?.symbol}
            onSuccess={checkout.handleStripeSuccess}
          />
        </Suspense>
      )}

      {/* Auth modal for guest checkout */}
      <AuthModal
        isOpen={checkout.showAuthModal}
        onClose={() => checkout.setShowAuthModal(false)}
        onSuccess={checkout.handleAuthSuccess}
        initialRole="B2C"
      />
    </div>
  );
}
