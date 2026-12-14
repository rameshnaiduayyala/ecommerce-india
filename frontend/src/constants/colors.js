/**
 * Aha Konaseema Brand Design Tokens & Colors
 *
 * Logo palette: river teal, deep blue, coconut green and Konaseema gold.
 */

export const BRAND_COLORS = {
  DEEP_GREEN: "#075B73",

  VANOM_GREEN: "#0B9DB2",

  FRESH_GREEN: "#3BAA59",

  LIGHT_GREEN: "#E7F8FA",

  // Premium Gold - B2B pricing, enterprise labels, VIP tags
  PREMIUM_GOLD: "#F3B51B",

  // Soft Gold - Premium card backgrounds, warm pill badges
  SOFT_GOLD: "#FFF9E8",
};

export const COLOR_PALETTE = {
  brand: {
    deep: BRAND_COLORS.DEEP_GREEN,
    primary: BRAND_COLORS.VANOM_GREEN,
    fresh: BRAND_COLORS.FRESH_GREEN,
    light: BRAND_COLORS.LIGHT_GREEN,
  },
  gold: {
    premium: BRAND_COLORS.PREMIUM_GOLD,
    soft: BRAND_COLORS.SOFT_GOLD,
  },
  surface: {
    card: "#FFFFFF",
    bg: BRAND_COLORS.LIGHT_GREEN,
    header: BRAND_COLORS.DEEP_GREEN,
    sidebar: BRAND_COLORS.DEEP_GREEN,
    premiumBg: BRAND_COLORS.SOFT_GOLD,
  },
  text: {
    primary: "#12313B",
    secondary: "#3D6872",
    muted: "#6B8A91",
    light: "#E7F8FA",
    gold: BRAND_COLORS.PREMIUM_GOLD,
  },
  border: {
    default: "#CBE7EB",
    focus: BRAND_COLORS.VANOM_GREEN,
    gold: BRAND_COLORS.PREMIUM_GOLD,
  },
};

export default BRAND_COLORS;
