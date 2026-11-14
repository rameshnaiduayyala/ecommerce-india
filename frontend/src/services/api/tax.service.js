/**
 * Tax Service — Zero Tax Policy
 */
export const taxService = {
  calculateTax: async () => {
    return {
      totalTax: 0,
      effectiveRate: 0,
      taxType: "NO_TAX",
      taxBreakdown: [],
      isTaxExempt: true
    };
  },
};
