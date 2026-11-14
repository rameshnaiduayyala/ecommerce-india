import { useMemo } from "react";

/**
 * useCartTax — Zero Tax Policy
 * No sales tax or GST added to cart or checkout.
 */
export function useCartTax() {
  const taxData = useMemo(() => ({
    provider: "NO_TAX_POLICY",
    taxType: "NO_TAX",
    effectiveRate: 0,
    totalTax: 0,
  }), []);

  return { taxData, isCalculatingTax: false, estimatedTax: 0 };
}
