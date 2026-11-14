/**
 * Razorpay Payment Methods Registry for India
 * ─────────────────────────────────────────────────────────────────────────────
 * All payment processing is securely handled by Razorpay Gateway.
 * Supported instruments include UPI, RuPay/Debit/Credit Cards, NetBanking, and Wallets.
 */

export const PAYMENT_PROVIDERS = [
  // ── UPI (India's Most Popular) ───────────────────────────
  {
    id: "UPI",
    label: "UPI Instant Payment",
    sub: "Google Pay · PhonePe · Paytm · BHIM · Any UPI App / QR",
    icon: "⚡",
    countries: ["IN", "*"],
    recommended: true,
    group: "UPI",
    provider: "RAZORPAY",
  },

  // ── Card ─────────────────────────────────────────────────
  {
    id: "CARD",
    label: "Credit / Debit Cards",
    sub: "RuPay · Visa · Mastercard · Maestro · Amex",
    icon: "💳",
    countries: ["IN", "*"],
    recommended: false,
    group: "Card",
    provider: "RAZORPAY",
  },

  // ── Net Banking ──────────────────────────────────────────
  {
    id: "NETBANKING",
    label: "Net Banking",
    sub: "SBI · HDFC · ICICI · Axis · Kotak & 50+ Banks",
    icon: "🏦",
    countries: ["IN", "*"],
    group: "NetBanking",
    provider: "RAZORPAY",
  },

  // ── Wallets & PayLater ───────────────────────────────────
  {
    id: "WALLET",
    label: "Wallets & Pay Later",
    sub: "Paytm · PhonePe · Amazon Pay · Mobikwik · Simpl",
    icon: "👛",
    countries: ["IN", "*"],
    group: "Wallet",
    provider: "RAZORPAY",
  },
];

export function getProvidersForCountry(countryCode) {
  return PAYMENT_PROVIDERS.filter(
    (p) => p.countries.includes("*") || p.countries.includes(countryCode)
  );
}

export function getBackendProvider(checkoutProviderId) {
  return "RAZORPAY";
}

export function isRedirectProvider(checkoutProviderId) {
  return false;
}

export function groupProviders(providers) {
  return providers.reduce((acc, p) => {
    const key = p.group || "Other";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});
}
