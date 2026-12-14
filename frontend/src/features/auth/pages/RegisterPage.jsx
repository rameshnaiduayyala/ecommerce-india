import React from "react";
import { Link } from "react-router-dom";
import { SEO } from "@/components/common/SEO.jsx";
import {
  ShoppingBag,
  Truck,
  ShieldCheck,
  Leaf,
  Sparkles,
} from "lucide-react";
import { useRegisterForm } from "../hooks/useRegisterForm.js";
import { RegisterFormCard } from "../components/RegisterFormCard.jsx";

export { ForgotPasswordPage } from "./ForgotPasswordPage.jsx";

const VALUE_PROPOSITIONS = [
  {
    icon: ShoppingBag,
    title: "Traditional sweets",
    description: "Putharekulu, mithai & savouries",
    color: "bg-[#FFF5C9] text-[#A96E06]",
  },
  {
    icon: Truck,
    title: "Freshly packed",
    description: "Made for every Indian celebration",
    color: "bg-[#E7F8FA] text-[#087F98]",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    description: "Safe payments in INR",
    color: "bg-[#E7F8FA] text-[#075B73]",
  },
  {
    icon: Leaf,
    title: "Made in India",
    description: "Konaseema flavours, delivered across India",
    color: "bg-[#E6F4E8] text-[#3B8B4B]",
  },
];

export function RegisterPage() {
  const {
    formData,
    countriesList,
    loading,
    errorMessage,
    handleChange,
    handleSubmit,
  } = useRegisterForm();

  return (
    <div className="relative min-h-[92vh] flex items-center justify-center py-4 sm:py-6 px-4 sm:px-6 lg:px-8 overflow-hidden bg-[#eefafa]">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#19B7C8]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#F3B51B]/20 blur-3xl" />

      <SEO
        title="Create Your Account | Aha Konaseema"
        description="Create your Aha Konaseema account to shop Putharekulu, Indian sweets, savouries and gift boxes."
        noindex={true}
      />

      {/* ── Main Two-Column Container (Top-Aligned Matching Reference Design) ── */}
      <div className="relative z-10 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch rounded-[32px] border border-white bg-white/70 p-4 shadow-[0_28px_80px_rgba(7,91,115,.16)] backdrop-blur-xl lg:p-6">
        {/* ── Left Column: Value Proposition & Brand Header ── */}
        <div className="lg:col-span-5 space-y-6 lg:space-y-7 rounded-[26px] bg-[#075B73] p-7 text-white sm:p-10 lg:pt-10">
          {/* Badge: Join Aha Konaseema */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#19B7C8]/30 text-[#BDECF0] text-xs font-bold shadow-xs backdrop-blur-sm">
            <Leaf className="w-3.5 h-3.5 fill-[#F3B51B] text-[#F3B51B]" />
            <span>Join Aha Konaseema</span>
          </div>

          {/* Heading */}
          <div className="space-y-3">
            <img src="/aha-konaseema-logo.png" alt="Aha Konaseema" className="mb-7 w-[230px] drop-shadow-xl" />
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-[1.08]">
              Your sweet <br />
              journey starts here.
            </h1>
            <p className="text-sm sm:text-base text-[#BDECF0] font-medium leading-relaxed max-w-md">
              Create an account for faster checkout, fresh Indian sweets, and easy order tracking.
            </p>
          </div>

          {/* 4 Feature Bullet Points */}
          <div className="space-y-4 pt-1 max-w-md">
            {VALUE_PROPOSITIONS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-xs border border-white/60 ${item.color}`}
                  >
                    <Icon className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#BDECF0]/75 font-medium">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Right Column: Register Form Card ── */}
        <div className="lg:col-span-7 flex justify-center lg:justify-end">
          <RegisterFormCard
            formData={formData}
            handleChange={handleChange}
            countriesList={countriesList}
            loading={loading}
            errorMessage={errorMessage}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
