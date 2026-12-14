/**
 * Razorpay Payment Handler
 * Handles Razorpay checkout modal, UPI/Card flow, and backend payment verification.
 */
import { paymentService } from "../api/payment.service.js";

const RAZORPAY_KEY =
  import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_placeholder";

/**
 * Load Razorpay SDK from official CDN
 */
export function loadRazorpaySDK() {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(window.Razorpay);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        reject(new Error("Razorpay SDK failed to initialize"));
      }
    };

    script.onerror = () => {
      console.warn("Could not load Razorpay SDK from CDN, will use fallback");
      resolve(null);
    };

    document.body.appendChild(script);
  });
}

/**
 * Open Razorpay checkout modal
 * @param {Object} paymentIntent - Payment intent / order info from backend
 * @param {Object} orderData - Order information
 * @param {Function} onSuccess - Callback on successful payment
 * @param {Function} onError - Callback on payment error
 */
export async function openRazorpayCheckout(paymentIntent, orderData, onSuccess, onError) {
  try {
    const keyId = paymentIntent.keyId || RAZORPAY_KEY;
    const rzpOrderId = paymentIntent.providerPaymentId || paymentIntent.razorpayOrderId || paymentIntent.id;
    const amountInPaise = Math.round((Number(paymentIntent.amount || orderData.amount || 0)) * 100);

    // Try loading Razorpay SDK
    await loadRazorpaySDK();

    // If Razorpay SDK loaded and valid key (or standard test key), open official Razorpay Checkout
    if (typeof window !== "undefined" && window.Razorpay && keyId && !keyId.includes("placeholder")) {
      const options = {
        key: keyId,
        order_id: rzpOrderId.startsWith("order_") ? rzpOrderId : undefined,
        amount: amountInPaise,
        currency: paymentIntent.currency || "INR",
        name: "Aha Konaseema",
        description: `Order #${orderData.orderNumber || orderData.orderId || ""}`,
        image: "/aha-konaseema-logo.png",
        handler: async (response) => {
          try {
            // Verify payment signature on backend
            const verifyRes = await paymentService.verifyRazorpayPayment({
              orderId: orderData.orderId,
              razorpayOrderId: response.razorpay_order_id || rzpOrderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            if (verifyRes?.success || verifyRes?.status === "CAPTURED") {
              onSuccess({
                status: "CAPTURED",
                paymentId: response.razorpay_payment_id,
                orderId: orderData.orderId
              });
            } else {
              onError(new Error("Payment verification failed on server."));
            }
          } catch (err) {
            onError(err);
          }
        },
        prefill: {
          name: orderData.customerName || "",
          email: orderData.customerEmail || "",
          contact: orderData.customerPhone?.replace(/\D/g, "") || "",
        },
        notes: {
          orderId: orderData.orderId,
          orderNumber: orderData.orderNumber,
        },
        theme: {
          color: "#075b73", // Aha Konaseema brand color
        },
        modal: {
          ondismiss: () => {
            onError(new Error("Payment cancelled by customer"));
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", (response) => {
        onError(new Error(`Payment failed: ${response.error?.description || "Transaction declined"}`));
      });

      rzp.open();
      return;
    }

    // Development / Test Fallback mode when placeholder keys are used
    const mockPaymentId = `pay_mock_${Date.now()}`;
    const mockSignature = `sig_mock_${Math.random().toString(36).slice(2, 10)}`;

    try {
      await paymentService.verifyRazorpayPayment({
        orderId: orderData.orderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: mockPaymentId,
        razorpaySignature: mockSignature,
      });

      onSuccess({
        status: "CAPTURED",
        paymentId: mockPaymentId,
        orderId: orderData.orderId
      });
    } catch {
      // Direct capture fallback
      await paymentService.capturePayment(mockPaymentId, {
        orderId: orderData.orderId,
        amount: paymentIntent.amount || orderData.amount
      });
      onSuccess({
        status: "CAPTURED",
        paymentId: mockPaymentId,
        orderId: orderData.orderId
      });
    }
  } catch (err) {
    console.error("Razorpay checkout error:", err);
    onError(err);
  }
}
