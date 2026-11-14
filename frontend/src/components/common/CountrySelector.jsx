import { useCountryStore } from "../../stores/country.store.js";

export default function CountrySelector() {
  const { country } = useCountryStore();

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800">
      <span>{country?.flag || "🇮🇳"}</span>
      <span>{country?.name || "India"}</span>
      <span className="text-slate-500 font-normal">
        ({country?.currency || "INR"} · {country?.symbol || "₹"})
      </span>
    </div>
  );
}
