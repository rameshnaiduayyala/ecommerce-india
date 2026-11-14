/**
 * Zero Tax Policy Engine
 * No tax is calculated or charged.
 */
export const TAX_DATASET = {};
export function calculateCheckoutTax() {
  return { totalTax: 0, effectiveRate: 0, itemsBreakdown: [] };
}
