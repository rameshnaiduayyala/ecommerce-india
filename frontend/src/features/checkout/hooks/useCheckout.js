import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { useCartStore } from "../../../stores/cart.store.js";
import { useCountryStore } from "../../../stores/country.store.js";
import { useAuthStore } from "../../../stores/auth.store.js";
import { useUIStore } from "../../../stores/ui.store.js";
import { Api } from "@/services/api/api-client.js";
import { ROUTES } from "../../../constants/routes.js";
import { openRazorpayCheckout } from "../../../services/payment/razorpay.handler.js";

// Default phone per country (city/state/postal left blank so user fills them correctly)
const COUNTRY_DEFAULTS = {
  US: { phone: "+1 213 000 0000" },
  CA: { phone: "+1 416 000 0000" },
  IN: { phone: "+91 98765 43210" },
};

function getDefaultForm(user, countryCode = "IN") {
  const geo = COUNTRY_DEFAULTS[countryCode] || COUNTRY_DEFAULTS.IN || COUNTRY_DEFAULTS.US;
  const paymentMethod = "UPI";
  return {
    fullName:     user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "",
    email:        user?.email   || "",
    phone:        user?.phone   || geo.phone,
    addressLine1: "",
    city:         "",
    state:        "",
    postalCode:   "",
    paymentMethod,
  };
}

export function useCheckout() {
  const navigate = useNavigate();
  const { cart, clearLocalCart }   = useCartStore();
  const { country }                = useCountryStore();
  const { isAuthenticated, user }  = useAuthStore();
  const { addToast }               = useUIStore();

  const [loading, setLoading]             = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [formData, setFormData]           = useState(() => getDefaultForm(user, country.code));
  // Saved Addresses for Authenticated Customer
  const { data: savedAddressesData = [] } = useQuery({
    queryKey: ["checkout-saved-addresses"],
    queryFn: async () => {
      if (!isAuthenticated) return [];
      try {
        const res = await Api.user.getAddresses();
        if (Array.isArray(res)) return res;
        return res?.data || res?.items || [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(isAuthenticated),
  });
  const savedAddresses = Array.isArray(savedAddressesData) ? savedAddressesData : [];

  const [selectedAddressId, setSelectedAddressId] = useState("new");
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);

  // Auto-prefill default address when saved addresses load
  useEffect(() => {
    if (savedAddresses.length > 0 && selectedAddressId === "new") {
      const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
      if (defaultAddr && !formData.addressLine1) {
        setSelectedAddressId(defaultAddr.id);
        setFormData((prev) => ({
          ...prev,
          fullName: defaultAddr.fullName || prev.fullName,
          phone: defaultAddr.phone || prev.phone,
          addressLine1: defaultAddr.addressLine1 || "",
          addressLine2: defaultAddr.addressLine2 || "",
          city: defaultAddr.city || "",
          state: defaultAddr.state || "",
          postalCode: defaultAddr.postalCode || "",
        }));
      }
    }
  }, [savedAddresses]);

  const selectSavedAddress = (id) => {
    setSelectedAddressId(id);
    if (id === "new") {
      setFormData((prev) => ({
        ...prev,
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        postalCode: "",
      }));
      setAddressValidation(null);
      setShippingRates([]);
      setSelectedRate(null);
    } else {
      const target = savedAddresses.find((a) => a.id === id);
      if (target) {
        setFormData((prev) => ({
          ...prev,
          fullName: target.fullName || prev.fullName,
          phone: target.phone || prev.phone,
          addressLine1: target.addressLine1 || "",
          addressLine2: target.addressLine2 || "",
          city: target.city || "",
          state: target.state || "",
          postalCode: target.postalCode || "",
        }));
      }
    }
  };

  const [taxData, setTaxData]             = useState({ totalTax: 0, effectiveRate: 0, breakdown: [], isTaxReady: true });
  const [isCalculatingTax, setIsCalc]     = useState(false);

  // Shippo Live Carrier Rates & Address Verification State
  const [shippingRates, setShippingRates]         = useState([]);
  const [selectedRate, setSelectedRate]           = useState(null);
  const [isLoadingRates, setIsLoadingRates]       = useState(false);
  const [addressValidation, setAddressValidation] = useState(null);
  const [originWarehouse, setOriginWarehouse]     = useState(null);
  const [freeShippingEligible, setFreeEligible]   = useState(false);

  // Stripe Payment Element Modal state (kept for backward compatibility)
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [stripeSession, setStripeSession]         = useState(null);

  // ── Derived totals ──
  const subtotal   = cart.subtotal || 0;
  // Shipping strictly comes from selected Shippo carrier rate; NO default $4.99!
  const shipping   = (selectedRate !== null && selectedRate?.amount !== undefined)
    ? parseFloat(selectedRate.amount || 0)
    : 0;
  const taxAmount  = 0; // Zero tax policy for India ecommerce
  const grandTotal = subtotal + (shipping !== null ? shipping : 0);

  // ── Validation Readiness for Place Order ──
  const isShippingReady = selectedRate !== null && shipping !== null && !isLoadingRates;
  const isTaxReady      = true; // Zero tax policy - always ready
  const isAddressComplete = !!(
    formData.addressLine1?.trim() &&
    formData.city?.trim() &&
    formData.postalCode?.trim()
  );

  let disabledReason = null;
  if (!cart?.items || cart.items.length === 0) {
    disabledReason = "Your shopping cart is empty.";
  } else if (!formData.addressLine1?.trim()) {
    disabledReason = "Please enter your delivery street address.";
  } else if (!formData.city?.trim() || !formData.postalCode?.trim()) {
    disabledReason = "Please complete your city and PIN code / postal code.";
  } else if (addressValidation && !addressValidation.isValid) {
    disabledReason = "Please correct the delivery address.";
  } else if (isLoadingRates) {
    disabledReason = "Calculating shipping delivery options...";
  } else if (!isShippingReady && shippingRates.length > 0) {
    disabledReason = "Please select a shipping delivery method.";
  }

  const canPlaceOrder = !disabledReason && !loading;

  // Sync user fields when auth state changes
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || prev.fullName,
        email:    user.email || prev.email,
        phone:    user.phone || prev.phone,
      }));
    }
  }, [user]);

  // When country changes reset address fields so old city/postal don't persist with new country
  useEffect(() => {
    const geo = COUNTRY_DEFAULTS[country.code] || COUNTRY_DEFAULTS.US;
    setFormData((prev) => ({
      ...prev,
      phone:        prev.phone || geo.phone,
      // Clear address fields so user fills them correctly for the new country
      addressLine1: "",
      city:         "",
      state:        "",
      postalCode:   "",
    }));
    // Also clear shipping rates on country change
    setShippingRates([]);
    setSelectedRate(null);
    setAddressValidation(null);
  }, [country.code]);

  // ── Zero Tax Policy (India Ecommerce - No Tax) ──
  useEffect(() => {
    setTaxData({
      totalTax: 0,
      effectiveRate: 0,
      calculationId: null,
      breakdown: [],
      taxabilityReason: "no_tax",
      jurisdiction: "India",
      isStripeTax: false,
      isTaxReady: true,
    });
    setIsCalc(false);
  }, []);

  // ── Shippo Address Validation & Real-Time Carrier Rates ───────────────
  const fetchShippoRates = async (showLoadingState = true) => {
    // Strictly require street address and postal code before attempting validation or rates
    const hasStreet = Boolean(formData.addressLine1 && formData.addressLine1.trim().length >= 4);
    const hasPostal = Boolean(formData.postalCode && formData.postalCode.trim().length >= 2);

    if (!hasStreet || !hasPostal) {
      setAddressValidation(null);
      setShippingRates([]);
      setSelectedRate(null);
      if (showLoadingState) setIsLoadingRates(false);
      return;
    }

    if (showLoadingState) setIsLoadingRates(true);

    try {
      // 1. Validate delivery address with Shippo
      let valData = null;
      if (country.code === "IN") {
        valData = { isValid: true, normalizedAddress: null };
        setAddressValidation(valData);
      } else {
        try {
          const valRes = await Api.shipping.validateAddress({
            fullName: formData.fullName,
            addressLine1: formData.addressLine1.trim(),
            city: formData.city?.trim() || "",
            state: formData.state?.trim() || "",
            postalCode: formData.postalCode.trim(),
            countryCode: country.code || "US",
            phone: formData.phone
          });
          valData = valRes?.isValid !== undefined 
            ? valRes 
            : (valRes?.data?.isValid !== undefined ? valRes.data : null);
          if (valData) {
            setAddressValidation(valData);
          }
        } catch (valErr) {
          console.warn("[Shippo] Address check notice:", valErr?.message || valErr);
          valData = { isValid: false, error: valErr?.message };
          setAddressValidation(valData);
        }
      }

      // ── STRICT GATE: WITHOUT A VALIDATED ADDRESS, NEVER FETCH OR DISPLAY RATES ──
      if (!valData || !valData.isValid) {
        setShippingRates([]);
        setSelectedRate(null);
        return;
      }

      // Auto-populate normalized postal address formatting if valid
      let effectiveLine1 = formData.addressLine1.trim();
      let effectiveCity = formData.city?.trim() || "";
      let effectiveState = formData.state?.trim() || "";
      let effectivePostal = formData.postalCode.trim();

      if (valData.normalizedAddress) {
        const norm = valData.normalizedAddress;
        if (norm.addressLine1) effectiveLine1 = norm.addressLine1;
        if (norm.city) effectiveCity = norm.city;
        if (norm.state) effectiveState = norm.state;
        if (norm.postalCode) effectivePostal = norm.postalCode;

        setFormData((prev) => {
          const isDifferent =
            (norm.city && norm.city !== prev.city) ||
            (norm.state && norm.state !== prev.state) ||
            (norm.postalCode && norm.postalCode !== prev.postalCode);
          if (isDifferent) {
            return {
              ...prev,
              addressLine1: norm.addressLine1 || prev.addressLine1,
              city: norm.city || prev.city,
              state: norm.state || prev.state,
              postalCode: norm.postalCode || prev.postalCode,
            };
          }
          return prev;
        });
      }

      // 2. Fetch Live Carrier Rates ONLY for the verified validated address
      const ratesRes = await Api.shipping.getShippingRates({
        shippingAddress: {
          fullName: formData.fullName || "Customer",
          addressLine1: effectiveLine1,
          city: effectiveCity,
          state: effectiveState,
          postalCode: effectivePostal,
          countryCode: country.code || "US",
          phone: formData.phone || ""
        },
        items: (cart.items || []).map(i => ({
          productId: i.productId || i.id,
          variantId: i.variantId && i.variantId !== (i.productId || i.id) ? i.variantId : null,
          quantity: i.quantity || 1
        })),
        subtotal
      });

      // Support axios unwrapped response: ratesRes can be { rates: [...], originWarehouse: {...} },
      // raw array [...], or wrapped { success: true, data: { rates: [...] } }
      let rates = [];
      let origin = null;
      let freeEligible = false;

      if (Array.isArray(ratesRes)) {
        rates = ratesRes;
      } else if (Array.isArray(ratesRes?.rates)) {
        rates = ratesRes.rates;
        origin = ratesRes.originWarehouse || null;
        freeEligible = !!ratesRes.freeShippingEligible;
      } else if (Array.isArray(ratesRes?.data?.rates)) {
        rates = ratesRes.data.rates;
        origin = ratesRes.data.originWarehouse || null;
        freeEligible = !!ratesRes.data.freeShippingEligible;
      } else if (Array.isArray(ratesRes?.data)) {
        rates = ratesRes.data;
        origin = ratesRes.originWarehouse || null;
        freeEligible = !!ratesRes.freeShippingEligible;
      }

      if (!rates || rates.length === 0) {
        // Domestic Indian shipping defaults
        if (country.code === "IN") {
          rates = [
            {
              id: "rate_std_free",
              carrier: "India Post / Delhivery",
              service: "Standard Delivery (Free)",
              amount: 0,
              estimatedDays: 3,
              currency: "INR",
            },
            {
              id: "rate_exp_fast",
              carrier: "Blue Dart / Express",
              service: "Priority Air Express (₹99)",
              amount: 99,
              estimatedDays: 1,
              currency: "INR",
            }
          ];
          freeEligible = true;
        }
      }

      if (rates.length > 0) {
        setShippingRates(rates);
        if (origin) setOriginWarehouse(origin);
        setFreeEligible(freeEligible);

        // Auto-select lowest/first rate if not yet chosen or rate is no longer valid
        setSelectedRate(prev => {
          if (prev && rates.some(r => r.id === prev.id)) return prev;
          return rates[0] || null;
        });
      } else {
        setShippingRates([]);
        setSelectedRate(null);
      }
    } catch (err) {
      console.warn("[Shippo] Rate query notice:", err?.message || err);
      if (country.code === "IN") {
        const defaultInRates = [
          {
            id: "rate_std_free",
            carrier: "India Post / Delhivery",
            service: "Standard Delivery (Free)",
            amount: 0,
            estimatedDays: 3,
            currency: "INR",
          }
        ];
        setShippingRates(defaultInRates);
        setSelectedRate(defaultInRates[0]);
      } else {
        setShippingRates([]);
        setSelectedRate(null);
      }
    } finally {
      if (showLoadingState) {
        setIsLoadingRates(false);
      }
    }
  };

  useEffect(() => {
    let isCancelled = false;

    const timer = setTimeout(() => {
      if (!isCancelled) {
        fetchShippoRates(true);
      }
    }, 350);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [
    formData.addressLine1,
    formData.city,
    formData.state,
    formData.postalCode,
    country.code,
    subtotal,
    cart.items?.length
  ]);

  const recalculateRates = () => fetchShippoRates(true);

  // ── Handlers ─────────────────────────────────────────────────────
  const setField = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const executeOrder = async (fd = formData) => {
    setLoading(true);
    try {
      const checkoutPayload = {
        countryId: country.id || country.code,
        currencyCode: country.currency || "USD",
        shippingCharges: shipping,
        shippingRateId: selectedRate?.id || null,
        shippingCarrier: selectedRate?.carrier || null,
        shippingMethod: selectedRate?.service || null,
        tax: taxAmount,
        discount: 0,
        paymentMethod: fd.paymentMethod,
        items: (cart.items || []).map((item) => ({
          productId: item.productId || item.id,
          variantId: item.variantId && item.variantId !== (item.productId || item.id) ? item.variantId : null,
          quantity: item.quantity || 1,
        })),
        shippingAddress: {
          fullName:     fd.fullName || `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "Valued Customer",
          phone:        fd.phone || "+10000000000",
          addressLine1: fd.addressLine1 || "Main Street",
          city:         fd.city || "City",
          state:        fd.state || "CA",
          postalCode:   fd.postalCode || "90001",
          countryCode:  country.code || "US",
        },
      };

      const checkoutRes = await Api.checkout.processCheckout(checkoutPayload);
      const order = checkoutRes?.order || {
        id: checkoutRes?.orderId || checkoutRes?.id,
        orderNumber: checkoutRes?.orderNumber || (checkoutRes?.orderId ? `ORD-${checkoutRes.orderId.slice(0, 8).toUpperCase()}` : null),
        total: Number(checkoutRes?.total || checkoutRes?.totalAmount || checkoutRes?.amount || grandTotal),
        totalAmount: Number(checkoutRes?.total || checkoutRes?.totalAmount || checkoutRes?.amount || grandTotal),
        currencyCode: checkoutRes?.currency || country.currency || "USD",
        status: checkoutRes?.status || "PENDING_PAYMENT",
      };

      if (!order?.id) {
        throw new Error("Unable to create checkout order session.");
      }

      // Save new address to profile if customer requested
      if (saveAddressToProfile && selectedAddressId === "new" && isAuthenticated) {
        try {
          await Api.user.addAddress({
            name: "Home",
            fullName: fd.fullName,
            phone: fd.phone,
            addressLine1: fd.addressLine1,
            addressLine2: fd.addressLine2 || null,
            city: fd.city,
            state: fd.state || null,
            postalCode: fd.postalCode,
            countryCode: country.code || "US",
            isDefault: false
          });
        } catch (saveErr) {
          console.warn("Could not save address to customer profile:", saveErr.message);
        }
      }

      const displayOrderNumber = order?.orderNumber || `ORD-${order.id.slice(0, 8).toUpperCase()}`;
      const clientSecret = checkoutRes?.clientSecret || order?.clientSecret;
      const publishableKey = checkoutRes?.publishableKey || order?.publishableKey;

      // 1. Razorpay Gateway (Primary payment processor for India)
      if (
        checkoutRes?.provider === "RAZORPAY" ||
        checkoutRes?.razorpayOrderId ||
        checkoutRes?.providerPaymentId ||
        country.code === "IN" ||
        !clientSecret
      ) {
        setLoading(false);
        const rzpIntent = {
          id: checkoutRes?.razorpayOrderId || checkoutRes?.providerPaymentId || order.id,
          providerPaymentId: checkoutRes?.razorpayOrderId || checkoutRes?.providerPaymentId,
          amount: Number(order.total || order.totalAmount || grandTotal),
          currency: order.currencyCode || country.currency || "INR",
          keyId: checkoutRes?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_placeholder",
        };

        return new Promise((resolve) => {
          openRazorpayCheckout(
            rzpIntent,
            {
              orderId: order.id,
              orderNumber: displayOrderNumber,
              customerName: fd.fullName,
              customerEmail: fd.email,
              customerPhone: fd.phone,
              amount: Number(order.total || order.totalAmount || grandTotal),
            },
            async (result) => {
              clearLocalCart();
              try { confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ["#008522", "#D9A000", "#5DBB68", "#FFD34D"] }); } catch {}
              addToast({ title: "Payment Successful!", message: `Order #${displayOrderNumber} confirmed.`, type: "success" });
              navigate(`${ROUTES.ORDERS}/${order.id}`);
              resolve();
            },
            (error) => {
              addToast({ 
                title: "Payment Not Completed", 
                message: error?.message || "Please complete payment to confirm your order.", 
                type: "warning" 
              });
              resolve();
            }
          );
        });
      }

      // 2. Stripe Payment Element (fallback if clientSecret explicitly provided)
      if (clientSecret) {
        setStripeSession({
          clientSecret,
          publishableKey,
          order,
          amount: Number(order.total || order.totalAmount || checkoutRes?.amount || grandTotal),
          currency: order.currencyCode || country.currency || "INR",
          symbol: country.symbol || "₹",
        });
        setIsStripeModalOpen(true);
        setLoading(false);
        return;
      }

      // 3. PayPal redirect
      if (fd.paymentMethod === "PAYPAL") {
        try {
          const paymentRes = await Api.payments.createPaymentIntent(order.id, "PAYPAL");
          if (paymentRes?.approvalUrl) {
            window.location.href = paymentRes.approvalUrl;
            return;
          }
        } catch (err) {
          console.warn("Payment intent gateway response:", err?.message || err);
        }
      }

      // 4. Default order completion
      clearLocalCart();
      try { confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ["#008522", "#D9A000", "#5DBB68", "#FFD34D"] }); } catch {}
      addToast({ title: "Order Placed Successfully!", message: `Order #${displayOrderNumber} confirmed.`, type: "success" });
      navigate(`${ROUTES.ORDERS}/${order.id}`);
    } catch (err) {
      console.error("Checkout execution error:", err);
      addToast({ title: "Checkout Error", message: err.message || "Failed to place order.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleStripeSuccess = async (paymentIntent) => {
    const order = stripeSession?.order;
    const displayOrderNumber = order?.orderNumber || (order?.id ? `ORD-${order.id.slice(0, 8).toUpperCase()}` : "—");

    try {
      // Capture payment, convert stock reservation to SALE, commit tax, generate invoice
      await Api.payments.capturePayment(paymentIntent.id, {
        orderId: order?.id,
        amount: stripeSession?.amount
      });
    } catch (err) {
      console.warn("Capture confirmation notice:", err?.message || err);
    }

    clearLocalCart();
    setIsStripeModalOpen(false);
    setStripeSession(null);

    try {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ["#008522", "#D9A000", "#5DBB68", "#FFD34D"] });
    } catch {}

    addToast({
      title: "Payment Successful!",
      message: `Order #${displayOrderNumber} confirmed. Your invoice has been generated.`,
      type: "success"
    });

    if (order?.id) {
      navigate(`${ROUTES.ORDERS}/${order.id}`);
    } else {
      navigate(ROUTES.ORDERS);
    }
  };

  const closeStripeModal = () => {
    setIsStripeModalOpen(false);
    addToast({
      title: "Payment Pending",
      message: "Your order is pending payment. You can complete payment at any time from your orders page.",
      type: "info"
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canPlaceOrder) {
      addToast({
        title: "Order Incomplete",
        message: disabledReason || "Please verify your shipping method and tax before placing order.",
        type: "warning"
      });
      return;
    }
    if (!isAuthenticated) { setShowAuthModal(true); return; }
    await executeOrder(formData);
  };

  const handleAuthSuccess = (loggedInUser) => {
    const fd = { ...formData, fullName: `${loggedInUser.firstName || ""} ${loggedInUser.lastName || ""}`.trim() || formData.fullName, email: loggedInUser.email || formData.email };
    setFormData(fd);
    executeOrder(fd);
  };

  const applyNormalizedAddress = () => {
    const norm = addressValidation?.normalizedAddress;
    if (!norm) return;
    setFormData((prev) => ({
      ...prev,
      addressLine1: norm.addressLine1 || prev.addressLine1,
      city: norm.city || prev.city,
      state: norm.state || prev.state,
      postalCode: norm.postalCode || prev.postalCode,
    }));
    addToast({
      title: "Address Standardized",
      message: "Applied official postal address formatting.",
      type: "success"
    });
  };

  return {
    // state
    formData, setField, loading, showAuthModal, setShowAuthModal,
    taxData, isCalculatingTax, isTaxReady,
    // Shippo Shipping
    shippingRates, selectedRate, setSelectedRate, isLoadingRates, recalculateRates,
    isShippingReady, addressValidation, originWarehouse, freeShippingEligible,
    applyNormalizedAddress,
    // Order Validation
    canPlaceOrder, disabledReason,
    // Stripe Modal
    isStripeModalOpen, stripeSession, handleStripeSuccess, closeStripeModal,
    // totals
    subtotal, taxAmount, shipping, grandTotal,
    // country
    country, isAuthenticated,
    // Saved addresses & different destination management
    savedAddresses, selectedAddressId, selectSavedAddress,
    saveAddressToProfile, setSaveAddressToProfile,
    // actions
    handleSubmit, handleAuthSuccess,
    // cart
    cart,
  };
}
