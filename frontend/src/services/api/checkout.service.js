import { apiClient } from "./axios.js";

export const checkoutService = {
  processCheckout: async (payload) => {
    return apiClient.post("/checkout", payload, { timeout: 60000 });
  },

  calculateStripeTax: async () => {
    return {
      taxAmount: 0,
      taxCalculationId: null,
      taxBreakdown: [],
      rate: 0,
      taxabilityReason: "no_tax",
      jurisdiction: "India",
      isCalculatedViaStripe: false
    };
  },
};
