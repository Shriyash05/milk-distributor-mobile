// services/RazorpayService.js

let RazorpayCheckout = null;
try {
  RazorpayCheckout = require("react-native-razorpay").default;
} catch (err) {
  console.log("Razorpay native module not available (Expo Go?)");
}

import axios from "axios";
import { Alert } from "react-native";
import Constants from "expo-constants";

const isExpoGo = Constants.appOwnership === "expo";

// ✅ API URL from ENV
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

const RazorpayService = {

  // ============================
  // CREATE ORDER (BACKEND)
  // ============================
  createOrder: async (amount, currency = "INR") => {
    try {
      /*
        Razorpay expects amount in paise
        If amount = ₹100 → send 10000
      */

      const amountInPaise = Math.round(Number(amount) * 100);

      const response = await axios.post(
        `${BASE_URL}/api/payment/create-order`,
        {
          amount: amountInPaise,
          currency,
        }
      );

      if (!response?.data?.success) {
        throw new Error("Order creation failed");
      }

      return response.data;

    } catch (error) {
      console.error(
        "Razorpay createOrder error:",
        error?.response?.data || error
      );

      throw new Error(
        error?.response?.data?.message ||
          error.message ||
          "Failed to create payment order"
      );
    }
  },

  // ============================
  // OPEN CHECKOUT
  // ============================
  openCheckout: async ({
    order_id,
    amount,
    currency,
    key_id,
    prefill = {},
    name = "Kumar Milk Distributor",
    description = "Milk Order Payment",
  }) => {

    // 🚫 Expo Go cannot run Razorpay native SDK
    if (isExpoGo) {
      Alert.alert(
        "Payment Not Supported",
        "Razorpay payments require a development build or APK. Expo Go does not support native payment SDKs."
      );
      throw new Error("Razorpay not supported in Expo Go");
    }

    if (!RazorpayCheckout) {
      throw new Error("Razorpay SDK not loaded");
    }

    const options = {
      description,
      image: "https://img.icons8.com/color/48/000000/milk-bottle.png",
      currency: currency || "INR",
      key: key_id,
      amount: amount, // already paise
      name,
      order_id,

      prefill: {
        email: prefill.email || "",
        contact: prefill.contact || "",
        name: prefill.name || "",
      },

      theme: {
        color: "#54a9f7",
      },
    };

    try {
      const data = await RazorpayCheckout.open(options);

      /*
        returns:
        {
          razorpay_payment_id,
          razorpay_order_id,
          razorpay_signature
        }
      */

      return data;

    } catch (error) {
      console.error("Razorpay Checkout Error:", error);

      if (error?.description) {
        throw new Error(error.description);
      }

      throw new Error("Payment cancelled or failed");
    }
  },
};

export default RazorpayService;