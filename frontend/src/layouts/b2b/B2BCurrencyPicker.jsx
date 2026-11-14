import React from "react";
import { useCountryStore } from "@/stores/country.store.js";

export function B2BCurrencyPicker({ className = "" }) {
  const { country } = useCountryStore();

  return (
    <div
      className={`flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 ${className}`}
    >
      <span className="text-sm leading-none">{country?.flag || "🇮🇳"}</span>
      <span>IN (INR · ₹)</span>
    </div>
  );
}

export default B2BCurrencyPicker;
