import React, { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Api } from "@/services/api/api-client.js";
import { useCountryStore } from "../../../stores/country.store.js";
import { useCartStore } from "../../../stores/cart.store.js";
import { useUIStore } from "../../../stores/ui.store.js";
import { formatPrice } from "../../../utils/formatters.js";
import { SEO } from "../../../components/common/SEO.jsx";
import { Spinner } from "../../../components/ui/Alert.jsx";

// Modular Storefront Product Components
import { ProductGallery } from "../components/products/ProductGallery.jsx";
import { VariantSelector } from "../components/products/VariantSelector.jsx";
import { DeliveryTrustPillars } from "../components/products/DeliveryTrustPillars.jsx";
import { ProductHighlightsGrid, getHighlightIcon } from "../components/products/ProductHighlightsGrid.jsx";
import { ProductSpecifications } from "../components/products/ProductSpecifications.jsx";
import { RelatedProductsSection } from "../components/products/RelatedProductsSection.jsx";
import { StoreTrustBadges } from "../components/products/StoreTrustBadges.jsx";

import {
  Star,
  ChevronRight,
  Heart,
  Share2,
  ShoppingCart,
  Zap,
  Truck,
  RotateCcw,
  ShieldCheck,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2,
  Check,
  Minus,
  Plus,
  MapPin,
} from "lucide-react";

export function ProductDetailsPage() {
  const { slug } = useParams();
  const { country } = useCountryStore();
  const { cart, setCart, addItem, openCart } = useCartStore();
  const { addToast } = useUIStore();

  const [selectedImage, setSelectedImage] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState(null);

  useEffect(() => {
    setSelectedImage(0);
    setSelectedVariantId(null);
    setQuantity(1);
    window.scrollTo(0, 0);
  }, [slug]);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product-detail", slug, country.code],
    queryFn: () => Api.catalog.getProductBySlug(slug),
  });

  useEffect(() => {
    if (product?.variants?.length > 0 && !selectedVariantId) {
      setSelectedVariantId(product.variants[0].id);
    }
  }, [product, selectedVariantId]);

  const targetCategoryId = product?.categoryId || product?.category?.id || null;

  const { data: categoryProducts = [] } = useQuery({
    queryKey: ["related-category-products", targetCategoryId],
    queryFn: () => Api.catalog.getProducts(targetCategoryId ? { categoryId: targetCategoryId, limit: 12 } : { limit: 12 }),
    enabled: !!product,
  });

  const selectedVariantObj = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return null;
    return product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  }, [product, selectedVariantId]);

  const title = product?.name || "";
  const subtitle = product?.description || "";
  const brandName = useMemo(() => {
    if (product?.brand) {
      if (typeof product.brand === "object" && product.brand.name) return product.brand.name;
      if (typeof product.brand === "string" && product.brand.trim()) return product.brand.trim();
    }
    if (product?.brandName && typeof product.brandName === "string" && product.brandName.trim()) {
      return product.brandName.trim();
    }
    return null;
  }, [product]);
  const brand = brandName;
  const categoryName = typeof product?.category === "object" ? product.category?.name : product?.category || "General";

  // 1 Country (India), 1 Single Price
  const basePrice =
    selectedVariantObj?.price ??
    product?.basePrice ??
    product?.price ??
    1999;

  const price = Number(basePrice) || 0;

  const baseMrp =
    selectedVariantObj?.oldPrice ??
    product?.oldPrice ??
    product?.mrp ??
    (price > 0 ? Math.round(price * 1.25) : 2499);

  const mrp = Number(baseMrp) || price;
  const discount = product?.discount || (mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);
  const rating = product?.rating || 4.8;
  const reviewsCount = product?.reviewsCount || (product?.reviews?.length ?? 12);
  const answeredQuestions = Math.round(reviewsCount * 0.12) || 4;

  // Gallery
  const gallery = useMemo(() => {
    if (product?.images && Array.isArray(product.images) && product.images.length > 0) {
      return product.images.map((img) => (typeof img === "string" ? img : img.file?.url || img.url || img));
    }
    if (product?.gallery && Array.isArray(product.gallery) && product.gallery.length > 0) {
      return product.gallery;
    }
    if (product?.image) {
      return [product.image];
    }
    return [];
  }, [product]);

  // Estimated Delivery String
  const deliveryDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return `By ${d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })}`;
  }, []);

  // Dynamic Delivery & Policy Info from Database / Product API (optional per product)
  const deliveryInfoText = product?.deliveryInfo || product?.delivery_info || null;
  const returnPolicyText = product?.returnPolicy || product?.return_policy || null;
  const warrantyInfoText = product?.warrantyInfo || product?.warranty_info || null;

  // Highlights (Pills)
  const highlights = useMemo(() => {
    if (product?.keyHighlights && Array.isArray(product.keyHighlights) && product.keyHighlights.length > 0) {
      return product.keyHighlights.map((h) => ({
        label: h.label || "Highlight",
        value: h.value || "",
        icon: getHighlightIcon(h.label),
      }));
    }
    if (product?.highlights && Array.isArray(product.highlights) && product.highlights.length > 0) {
      return product.highlights.map((h) => ({
        label: h.label,
        value: h.value,
        icon: getHighlightIcon(h.label),
      }));
    }
    return [
      deliveryInfoText ? { label: "Delivery", value: deliveryInfoText, icon: Truck } : null,
      returnPolicyText ? { label: "Returns", value: returnPolicyText, icon: RotateCcw } : null,
      warrantyInfoText ? { label: "Warranty", value: warrantyInfoText, icon: ShieldCheck } : null,
      { label: "Authenticity", value: "100% Genuine Organic", icon: CheckCircle2 },
      { label: "Category", value: categoryName, icon: Cpu },
      { label: "Brand", value: brandName, icon: Sparkles },
      { label: "SKU", value: product?.sku || "Standard", icon: Layers },
      { label: "Rating", value: `${rating} / 5 Stars`, icon: Star },
    ].filter(Boolean);
  }, [product, deliveryInfoText, returnPolicyText, warrantyInfoText, brandName, categoryName, rating]);

  // Features list (only return if explicitly provided on product)
  const features = useMemo(() => {
    if (product?.features && Array.isArray(product.features) && product.features.length > 0) {
      return product.features;
    }
    return [];
  }, [product]);

  // Available Stock
  const availableStock = selectedVariantObj
    ? (selectedVariantObj.stock_quantity ?? selectedVariantObj.stock ?? 100)
    : (product?.stock ?? product?.totalStock ?? product?.stockQuantity ?? 100);

  const isOutOfStock = (product?.isActive === false) || availableStock <= 0;

  // Specifications
  const specifications = useMemo(() => {
    if (product?.specifications && Object.keys(product.specifications).length > 0) {
      return product.specifications;
    }
    const specs = {
      "Product Title": title,
      "Brand": brandName,
      "Category": categoryName,
      "SKU / Code": product?.sku || product?.id || "N/A",
      "Ranking": product?.isBestSeller ? "#1 Best Seller in " + categoryName : (product?.isNew ? "New Launch" : "Premium Choice"),
    };
    if (deliveryInfoText) specs["Delivery"] = deliveryInfoText;
    if (returnPolicyText) specs["Return Policy"] = returnPolicyText;
    if (warrantyInfoText) specs["Warranty"] = warrantyInfoText;
    specs["Stock Status"] = product?.isActive !== false && availableStock > 0 ? `${availableStock} Units In Stock` : "Out of Stock";
    return specs;
  }, [product, title, brandName, categoryName, deliveryInfoText, returnPolicyText, warrantyInfoText, availableStock]);

  // Related items - show only that category related products
  const relatedList = useMemo(() => {
    const raw = Array.isArray(categoryProducts?.items)
      ? categoryProducts.items
      : Array.isArray(categoryProducts?.data)
      ? categoryProducts.data
      : Array.isArray(categoryProducts)
      ? categoryProducts
      : [];

    const currentCatId = product?.categoryId || product?.category?.id;
    const currentCatSlug = product?.category?.slug;

    const filtered = raw.filter((p) => {
      // Exclude current active product
      if (p.slug === slug || p.id === product?.id || p.id === slug) return false;

      // Filter only matching category
      if (currentCatId) {
        const itemCatId = p.categoryId || p.category?.id;
        const itemCatSlug = p.category?.slug;
        return (
          itemCatId === currentCatId ||
          (currentCatSlug && (itemCatSlug === currentCatSlug || p.category === currentCatSlug))
        );
      }
      return true;
    });

    return filtered.slice(0, 5);
  }, [categoryProducts, slug, product]);

  const handleAddToCart = () => {
    if (isOutOfStock) {
      addToast({
        title: "Out of Stock",
        message: `${title} is currently sold out.`,
        type: "warning",
      });
      return;
    }

    setAddingToCart(true);

    const activeVariant = selectedVariantObj || (product?.variants?.length > 0 ? product.variants[0] : null);
    const variantId = activeVariant?.id || null;
    const variantLabel =
      activeVariant?.name ||
      activeVariant?.variant_name ||
      (activeVariant?.attributes && typeof activeVariant.attributes === "object"
        ? Object.values(activeVariant.attributes).filter(Boolean).join(" / ")
        : null);

    const itemName = variantLabel ? `${title} - ${variantLabel}` : title;
    const resolvedProductId = product?.id || slug;
    const cartItemId = variantId ? `${resolvedProductId}_${variantId}` : resolvedProductId;

    addItem({
      id: cartItemId,
      productId: resolvedProductId,
      variantId: variantId,
      name: itemName,
      slug: product?.slug || slug,
      price: price,
      image: gallery[0] || product?.image,
      quantity,
      sku: activeVariant?.sku || product?.sku,
    });

    addToast({
      title: "Added to Cart",
      message: `${quantity}× ${itemName} was added to your cart.`,
      type: "success",
    });

    setTimeout(() => {
      setAddingToCart(false);
      openCart();
    }, 400);
  };

  const handleWishlist = () => {
    setWishlisted(!wishlisted);
    addToast({
      title: wishlisted ? "Removed from Wishlist" : "Added to Wishlist",
      message: `${title} ${wishlisted ? "removed from" : "saved to"} your wishlist.`,
      type: "info",
    });
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: subtitle || `Check out ${title} on Vanom Organics`,
          url: shareUrl,
        });
        return;
      } catch (error) {
        // User canceled share dialogue
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        addToast({
          title: "Link Copied!",
          message: "Product link copied to your clipboard.",
          type: "success",
        });
        setTimeout(() => setCopiedShare(false), 2000);
      } catch {
        addToast({
          title: "Unable to Copy",
          message: "Please copy the URL from your browser address bar.",
          type: "warning",
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 bg-[#fffdf5]">
        <Spinner size="lg" />
        <p className="text-sm font-semibold text-gray-500 animate-pulse">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-8 text-center bg-[#fffdf5]">
        <h2 className="text-2xl font-bold text-gray-900">Product Not Found</h2>
        <p className="text-sm text-gray-500 max-w-md">
          The requested product could not be found or has been removed from the catalog.
        </p>
        <Link
          to="/products"
          className="mt-2 rounded-full bg-[#075b73] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#0b9db2]"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fffdf5] pb-24 text-[#12313b]">
      <SEO
        title={`${title} - Buy Online | Aha Konaseema`}
        description={subtitle || `Buy ${title} online from Aha Konaseema. Traditional Indian sweets and Putharekulu, packed fresh.`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">

        {/* ─── Breadcrumbs ─── */}
        <nav className="mb-6 flex items-center gap-1.5 text-xs text-[#78959b]">
          <Link to="/" className="transition-colors hover:text-[#075b73]">Home</Link>
          <ChevronRight className="h-3 w-3 text-[#b7d6da]" />
          <Link to="/products" className="transition-colors hover:text-[#075b73]">{categoryName}</Link>
          {brand && (
            <>
              <ChevronRight className="w-3 h-3 text-gray-300" />
              <span className="text-[#78959b]">{brand}</span>
            </>
          )}
          <ChevronRight className="w-3 h-3 text-gray-300" />
          <span className="max-w-[180px] truncate font-semibold text-[#075b73] sm:max-w-xs">{title}</span>
        </nav>

        {/* ─── Main Product Section ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-14 items-start">

          {/* ── LEFT: Gallery ── */}
          <ProductGallery
            gallery={gallery}
            selectedImage={selectedImage}
            onSelectImage={setSelectedImage}
            title={title}
          />

          {/* ── RIGHT: Product Info Panel ── */}
          <div className="space-y-5 rounded-[30px] border border-[#dcecef] bg-white p-5 shadow-[0_14px_40px_rgba(7,91,115,.07)] sm:p-7 lg:sticky lg:top-6 lg:col-span-6">

            {/* Brand + Wishlist + Share row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {brandName && (
                    <span className="inline-flex items-center rounded-full bg-[#075b73] px-3 py-1 text-[10px] font-black uppercase tracking-[.12em] text-white shadow-sm">
                    {brandName}
                  </span>
                )}
                {product?.isBestSeller && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#c84b42] px-3 py-1 text-[10px] font-bold text-white shadow-sm">
                    #1 Best Seller
                  </span>
                )}
                {product?.isNew && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f3b51b] px-3 py-1 text-[10px] font-bold text-[#075b73] shadow-sm">
                    New Launch
                  </span>
                )}
                {product?.isFeatured && !product?.isBestSeller && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f8fa] px-3 py-1 text-[10px] font-bold text-[#075b73] shadow-sm">
                    Featured
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {/* Share Button */}
                <button
                  type="button"
                  onClick={handleShare}
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer shadow-2xs ${copiedShare
                      ? "bg-emerald-50 border-emerald-300 text-emerald-600"
                      : "bg-white border-gray-200 hover:border-emerald-300 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50/40"
                    }`}
                  title="Share product"
                  aria-label="Share product"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {/* Wishlist Button */}
                <button
                  type="button"
                  onClick={handleWishlist}
                  className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer shadow-2xs ${wishlisted
                      ? "bg-rose-50 border-rose-300 text-rose-500"
                      : "bg-white border-gray-200 hover:border-rose-300 text-gray-400 hover:text-rose-500 hover:bg-rose-50/40"
                    }`}
                  title="Save to wishlist"
                  aria-label="Save to wishlist"
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? "fill-rose-500" : ""}`} />
                </button>
              </div>
            </div>

            {/* Title */}
              <h1 className="text-2xl font-black leading-tight tracking-[-.025em] text-[#12313b] sm:text-[34px]">
              {title}
            </h1>

            {/* Rating row */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-3.5 h-3.5 fill-[#F9BC15] text-[#F9BC15]" />
                ))}
              </div>
              <span className="text-sm font-bold text-[#12313b]">{rating}</span>
              <span className="text-xs text-[#78959b]">({reviewsCount.toLocaleString()} ratings)</span>
              <span className="mx-0.5 h-3 w-px bg-[#dcecef]" />
              <span className="text-xs text-[#78959b]">{answeredQuestions} answered questions</span>
              <span className="text-xs text-[#78959b]">in <span className="font-semibold text-[#075b73]">{categoryName}</span></span>
            </div>

            {/* Divider */}
            <div className="h-px bg-[#e7f1f2]" />

            {/* Price block */}
            <div className="space-y-1">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-black leading-none tracking-tight text-[#c84b42] sm:text-4xl">
                  {formatPrice(price, country.currency, country.symbol)}
                </span>
                <span className="text-sm font-medium text-[#91a8ac] line-through">
                  {formatPrice(mrp, country.currency, country.symbol)}
                </span>
                {discount > 0 && (
                  <span className="rounded-full border border-[#f1d98a] bg-[#fff7d8] px-2.5 py-1 text-xs font-bold text-[#9a6b0b]">
                    {discount}% OFF
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#78959b]">Inclusive of all taxes. {deliveryInfoText || "Packed fresh for every order."}</p>
            </div>

            {/* Variant Selector */}
            <VariantSelector
              variants={product?.variants}
              selectedVariantId={selectedVariantObj?.id}
              onSelectVariant={setSelectedVariantId}
              country={country}
              baseFallbackPrice={product.basePrice}
            />

            {/* Delivery / Return / Warranty pillars */}
            <DeliveryTrustPillars
              deliveryInfo={deliveryInfoText}
              returnPolicy={returnPolicyText}
              warrantyInfo={warrantyInfoText}
            />

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <div className="flex h-14 shrink-0 items-center rounded-2xl border border-[#b8d9df] bg-[#f8fdfd] px-1">
                <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} disabled={isOutOfStock} aria-label="Decrease quantity" className="flex h-11 w-9 items-center justify-center rounded-xl text-[#075b73] transition-colors hover:bg-[#e7f8fa] disabled:opacity-40"><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center text-base font-black text-[#12313b]">{quantity}</span>
                <button type="button" onClick={() => setQuantity((current) => current + 1)} disabled={isOutOfStock} aria-label="Increase quantity" className="flex h-11 w-9 items-center justify-center rounded-xl text-[#075b73] transition-colors hover:bg-[#e7f8fa] disabled:opacity-40"><Plus className="h-4 w-4" /></button>
              </div>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl border-2 px-4 text-sm font-black transition-all active:scale-[0.98] ${isOutOfStock
                    ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                    : "border-[#075b73] text-[#075b73] hover:bg-[#e7f8fa] hover:shadow-sm"
                  }`}
              >
                {isOutOfStock ? (
                  <span>Sold Out</span>
                ) : addingToCart ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add to Bag</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`hidden h-14 rounded-2xl px-4 text-sm font-black transition-all active:scale-[0.98] shadow-sm sm:flex sm:min-w-[132px] sm:items-center sm:justify-center sm:gap-2 ${isOutOfStock
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
                    : "cursor-pointer bg-[#075b73] text-white hover:bg-[#0b9db2] hover:shadow-md hover:shadow-[#075b73]/20"
                  }`}
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>{isOutOfStock ? "Out of Stock" : "Buy Now"}</span>
              </button>
            </div>

          </div>
        </div>

        {/* ─── Below-fold Sections ─── */}
        <div className="mt-12 space-y-8">

          {/* Key Highlights */}
          <ProductHighlightsGrid highlights={highlights} />

          {/* Description + Specs (only show if description or real features exist) */}
          {(Boolean(product?.description?.trim()) || features.length > 0) && (
            <ProductSpecifications
              description={product?.description || ""}
              features={features}
              specifications={specifications}
            />
          )}

          {/* Related Products */}
          <RelatedProductsSection relatedProducts={relatedList} category={product?.category} />

          {/* Store Trust Strip */}
          <StoreTrustBadges />

        </div>
      </div>
    </div>
  );
}

export default ProductDetailsPage;

