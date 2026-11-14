import React from "react";
import { MapPin, CheckCircle2 } from "lucide-react";
import { IN_STATES } from "../../../constants/countries.js";

export function CartTaxEstimator({
  country,
  destination,
  setDestination,
}) {
  const regions = IN_STATES;
  const regionLabel = "State";
  const postalLabel = "PIN Code";
  const postalPlaceholder = "e.g. 500001";

  return (
    <div className="border-t border-border pt-3">
      <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
            <MapPin className="w-3.5 h-3.5 text-[#185e3e]" />
            <span>Tax Policy & Destination</span>
          </div>
          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 bg-emerald-100/60 px-2 py-0.5 rounded-full">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> No Tax (0%)
          </span>
        </div>

        {/* Country / Currency Info Bar */}
        <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-gray-200 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-base">{country.flag || (isIndia ? "🇮🇳" : "🇺🇸")}</span>
            <div>
              <div className="font-bold text-gray-900">
                {country.name || (isIndia ? "India" : "United States")}
              </div>
              <div className="text-[10px] text-gray-500">
                Currency: <span className="font-semibold text-gray-700">{country.currency || "INR"} ({country.symbol || "₹"})</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-black text-emerald-700">₹0.00 Tax</span>
            <p className="text-[9.5px] text-gray-400">All prices tax-free</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Dynamic State / Province Selector */}
          <div className="col-span-1">
            <label className="block text-[10px] font-bold text-gray-700 mb-1">
              {regionLabel}
            </label>
            <select
              value={destination.regionCode || (isIndia ? "MH" : "CA")}
              onChange={(e) => setDestination((prev) => ({ ...prev, regionCode: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs font-medium bg-white rounded-lg border border-gray-300 focus:outline-none focus:border-[#185e3e] focus:ring-1 focus:ring-[#185e3e]"
            >
              {regions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Postal / PIN Code Input */}
          <div className="col-span-1">
            <label className="block text-[10px] font-bold text-gray-700 mb-1">
              {postalLabel}
            </label>
            <input
              type="text"
              value={destination.postalCode}
              onChange={(e) => setDestination((prev) => ({ ...prev, postalCode: e.target.value }))}
              placeholder={postalPlaceholder}
              className="w-full px-2.5 py-1.5 text-xs bg-white rounded-lg border border-gray-300 focus:outline-none focus:border-[#185e3e] focus:ring-1 focus:ring-[#185e3e]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-500 pt-0.5">
          <span>Zero Tax Rate Applicable</span>
          <span className="text-emerald-700 font-semibold">100% Tax Free</span>
        </div>
      </div>
    </div>
  );
}
