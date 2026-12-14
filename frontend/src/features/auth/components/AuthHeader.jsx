import React from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { ROUTES } from "@/constants/routes.js";

export function AuthHeader({ title, subtitle, badgeText }) {
  return (
    <div className="text-center space-y-3">
      {/* Brand Logo with Gentle Hover Elevation & Drop Shadow */}
      <Link
        to={ROUTES.HOME}
        className="inline-block group transition-transform duration-200 hover:scale-102"
        title="Return to Aha Konaseema Home"
      >
        <div className="relative inline-block">
          {/* Subtle Ambient Halo behind Logo */}
          <div className="absolute -inset-2 bg-[#19B7C8]/25 blur-lg rounded-full pointer-events-none group-hover:bg-[#F3B51B]/30 transition-colors" />
          <img
            src="/aha-konaseema-logo.png"
            alt="Aha Konaseema"
            className="relative w-[190px] sm:w-[220px] h-auto object-contain mx-auto drop-shadow-md"
          />
        </div>
      </Link>

      {/* Optional Badge */}
      {badgeText && (
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-300 px-3 py-1 rounded-full border border-emerald-400/30 shadow-xs backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F3B51B] animate-pulse" />
            {badgeText}
          </span>
        </div>
      )}

      {/* Title & Subtitle */}
      <div className="space-y-1">
        {title && (
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-xs">
            {title}
          </h1>
        )}
        {subtitle && (
          <p className="text-xs text-[12px] text-[#BDECF0]/85 mx-auto leading-relaxed font-medium drop-shadow-xs">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default AuthHeader;
