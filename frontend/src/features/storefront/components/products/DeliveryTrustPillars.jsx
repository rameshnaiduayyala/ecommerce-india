import React from "react";
import { Truck, RotateCcw, ShieldCheck } from "lucide-react";

export function DeliveryTrustPillars({
  deliveryInfo,
  returnPolicy,
  warrantyInfo,
}) {
  const pillars = [
    deliveryInfo
      ? {
          title: "Delivery",
          desc: deliveryInfo,
          icon: Truck,
        }
      : null,
    returnPolicy
      ? {
          title: "Return Policy",
          desc: returnPolicy,
          icon: RotateCcw,
        }
      : null,
    warrantyInfo
      ? {
          title: "Warranty",
          desc: warrantyInfo,
          icon: ShieldCheck,
        }
      : null,
  ].filter(Boolean);

  if (pillars.length === 0) return null;

  const gridColsClass =
    pillars.length === 1
      ? "grid-cols-1"
      : pillars.length === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-3";

  return (
    <div className={`grid ${gridColsClass} gap-2.5`}>
      {pillars.map((p, idx) => {
        const Icon = p.icon;
        return (
          <div
            key={idx}
            className="flex items-center gap-2.5 rounded-2xl border border-[#dcecef] bg-[#f8fdfd] p-3 shadow-sm transition-all hover:border-[#83d8e0] hover:shadow-md"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e7f8fa] text-[#075b73]">
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[11px] font-bold leading-tight text-[#12313b]">{p.title}</h4>
              <p className="truncate text-[10px] leading-tight text-[#78959b]">{p.desc}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default DeliveryTrustPillars;
