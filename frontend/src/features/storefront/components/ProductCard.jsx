import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronDown, Heart, MapPin, Minus, PackageX, Plus, Share2, ShoppingBag, Sparkles, Star } from "lucide-react";
import { useProductCard } from "../hooks/useProductCard.js";
import { formatPrice } from "@/utils/formatters.js";

export function ProductCard({ product, badge = null, className = "" }) {
  const {
    country,
    price,
    originalPrice,
    discount,
    productImage,
    effectiveBadge,
    quantity,
    addingToCart,
    wishlisted,
    isOutOfStock,
    isVariable,
    selectedVariantObj,
    selectedVariantId,
    setSelectedVariantId,
    rating,
    reviewCount,
    handleAddToCart,
    handleStepQuantity,
    handleWishlist,
  } = useProductCard({ ...product, badge: product?.badge || badge });

  const [variantOpen, setVariantOpen] = useState(false);
  const productUrl = `/products/${product?.slug || product?.id || product?._id}`;
  const image = productImage || product?.images?.[0]?.url || product?.images?.[0] || product?.imageUrl;
  const categoryName = product?.category?.name || product?.category || "Indian sweets";
  const displayRating = rating || 4.8;
  const displayReviews = reviewCount || 0;
  const badgeText = effectiveBadge || badge;
  const isBestSeller = Boolean(product?.isBestSeller || badgeText?.toLowerCase?.().includes("best"));

  const variantLabel = (variant) => variant?.name || variant?.variant_name || (variant?.attributes ? Object.values(variant.attributes).filter(Boolean).join(" / ") : "Select size");
  const activeLabel = variantLabel(selectedVariantObj || product?.variants?.[0]);
  const shareProduct = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const url = `${window.location.origin}${productUrl}`;
    if (navigator.share) {
      try { await navigator.share({ title: product.name, text: product.name, url }); } catch { /* cancelled */ }
    } else {
      navigator.clipboard?.writeText(url);
    }
  };

  const variantOptions = useMemo(() => Array.isArray(product?.variants) ? product.variants : [], [product?.variants]);
  if (!product) return null;

  return (
    <article className={`group relative flex min-w-0 flex-col overflow-visible rounded-[28px] border border-[#dcecef] bg-white p-2 shadow-[0_8px_28px_rgba(7,91,115,.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#83d8e0] hover:shadow-[0_18px_42px_rgba(7,91,115,.14)] ${className}`}>
      <div className="relative aspect-[.92] overflow-hidden rounded-[22px] bg-[#eefafa] ring-1 ring-inset ring-white/80">
        <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-[#c8f1f0]/70 blur-[1px] transition-transform duration-700 group-hover:scale-125" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full border-[18px] border-[#f3b51b]/20" />
        <div className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-2.5 py-1 text-[9px] font-black uppercase tracking-[.12em] text-[#075b73] shadow-sm backdrop-blur-md"><MapPin className="h-3 w-3 text-[#c84b42]" /> Konaseema craft</div>
        <Link to={productUrl} className="absolute inset-0 flex items-center justify-center p-5" aria-label={product.name}>
          {image ? <img src={image} alt={product.name} loading="lazy" draggable={false} className="relative z-[1] h-full w-full object-contain transition-transform duration-500 group-hover:scale-105" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <span className="px-5 text-center font-serif text-lg font-semibold text-[#075b73]">{product.name}</span>}
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {(isBestSeller || discount > 0 || badgeText) && <span className={`rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-[.08em] shadow-sm ${isBestSeller ? "bg-[#c84b42] text-white" : "bg-[#F3B51B] text-[#075b73]"}`}>{isBestSeller ? "Best seller" : badgeText || `${discount}% off`}</span>}
          {product.isNew && <span className="rounded-full bg-[#075b73] px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-white">New</span>}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-2 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button type="button" onClick={handleWishlist} aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"} className={`flex h-9 w-9 items-center justify-center rounded-full border bg-white/95 shadow-sm transition-colors ${wishlisted ? "border-rose-200 text-rose-500" : "border-white text-[#3d6872] hover:border-[#83d8e0] hover:text-[#0b9db2]"}`}><Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} /></button>
          <button type="button" onClick={shareProduct} aria-label="Share product" className="flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white/95 text-[#3d6872] shadow-sm hover:border-[#83d8e0] hover:text-[#0b9db2]"><Share2 className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-4 sm:px-3">
        <div className="mb-2 flex items-center justify-between gap-2"><span className="truncate text-[10px] font-black uppercase tracking-[.14em] text-[#6b8a91]">{categoryName}</span>{isOutOfStock ? <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-rose-500"><PackageX className="h-3 w-3" /> Sold out</span> : <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#3b8b4b]"><Check className="h-3 w-3" /> Fresh batch</span>}</div>
        <Link to={productUrl} className="min-h-[2.7rem]"><h3 className="line-clamp-2 text-[17px] font-bold leading-6 tracking-[-.015em] text-[#12313b] transition-colors group-hover:text-[#087f98]">{product.name}</h3></Link>

        <div className="mt-3 flex items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff7d8] px-2 py-1 text-[10px] font-black text-[#a96e06]"><Star className="h-3 w-3 fill-current" /> {displayRating}</span><span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6b8a91]"><Sparkles className="h-3 w-3 text-[#f3b51b]" /> {displayReviews ? `${displayReviews} reviews` : "Loved by families"}</span></div>

        <div className="mt-3 flex items-end justify-between gap-2"><div className="flex items-baseline gap-2"><span className="text-xl font-black tracking-[-.03em] text-[#c84b42]">{formatPrice(price, country.currency, country.symbol)}</span>{originalPrice > price && <span className="text-xs text-[#8ca3a8] line-through">{formatPrice(originalPrice, country.currency, country.symbol)}</span>}</div>{originalPrice > price && <span className="text-[10px] font-black text-[#c07e09]">Save {discount}%</span>}</div>

        {isVariable && variantOptions.length > 0 && <div className="relative mt-3"><button type="button" onClick={() => setVariantOpen((open) => !open)} className="flex w-full items-center justify-between rounded-xl border border-[#cbe7eb] bg-[#f8fdfd] px-3 py-2 text-left text-xs font-bold text-[#075b73] hover:border-[#0b9db2]"><span className="truncate">{activeLabel}</span><ChevronDown className={`h-4 w-4 transition-transform ${variantOpen ? "rotate-180" : ""}`} /></button>{variantOpen && <div className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-44 overflow-y-auto rounded-xl border border-[#cbe7eb] bg-white p-1 shadow-xl">{variantOptions.map((variant) => <button key={variant.id} type="button" disabled={variant.stock !== undefined && variant.stock <= 0} onClick={() => { setSelectedVariantId(variant.id); setVariantOpen(false); }} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold ${selectedVariantId === variant.id ? "bg-[#e7f8fa] text-[#075b73]" : "text-slate-700 hover:bg-slate-50"} disabled:cursor-not-allowed disabled:opacity-40`}><span>{variantLabel(variant)}</span>{selectedVariantId === variant.id && <Check className="h-3.5 w-3.5" />}</button>)}</div>}</div>}

        <div className="mt-4 flex gap-2">
          <div className="flex h-11 shrink-0 items-center rounded-full border border-[#b8d9df] bg-white px-1 shadow-sm">
            <button type="button" onClick={(event) => handleStepQuantity(event, -1)} disabled={isOutOfStock} aria-label="Decrease quantity" className="flex h-9 w-8 items-center justify-center rounded-full text-[#075b73] transition-colors hover:bg-[#e7f8fa] disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button>
            <span className="w-6 text-center text-sm font-black text-[#12313b]">{quantity}</span>
            <button type="button" onClick={(event) => handleStepQuantity(event, 1)} disabled={isOutOfStock} aria-label="Increase quantity" className="flex h-9 w-8 items-center justify-center rounded-full text-[#075b73] transition-colors hover:bg-[#e7f8fa] disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
          </div>
          <button type="button" onClick={handleAddToCart} disabled={addingToCart || isOutOfStock} className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#075b73] px-3 py-3 text-[11px] font-black uppercase tracking-[.08em] text-white shadow-sm transition-all hover:bg-[#0b9db2] active:scale-[.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">{addingToCart ? <><Check className="h-4 w-4" /> Added</> : isOutOfStock ? <><PackageX className="h-4 w-4" /> Sold out</> : <><ShoppingBag className="h-4 w-4" /> Add to bag</>}</button>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
