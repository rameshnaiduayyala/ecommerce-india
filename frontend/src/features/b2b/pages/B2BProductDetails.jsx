import React, { useState, useMemo, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Api } from "@/services/api/api-client.js";
import { useCountryStore } from "../../../stores/country.store.js";
import { useUIStore } from "../../../stores/ui.store.js";
import { formatPrice } from "../../../utils/formatters.js";
import { ROUTES } from "../../../constants/routes.js";
import {
  Boxes,
  Layers,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  Tag,
  Globe2,
  Scale,
  ShoppingCart
} from "lucide-react";
import { Button } from "../../../components/ui/Button.jsx";
import { Badge } from "../../../components/ui/Badge.jsx";
import { Spinner } from "../../../components/ui/Alert.jsx";
import { TiptapViewer } from "@/components/common/TiptapViewer.jsx";
import { ProductGallery } from "@/features/storefront/components/products/ProductGallery.jsx";
import { formatImageUrl, resolveProductImageUrl, FALLBACK_PRODUCT_IMAGE } from "@/utils/image.js";

export function B2BProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { country } = useCountryStore();
  const { addToast } = useUIStore();

  const { data: product, isLoading, error } = useQuery({
    queryKey: ["b2b-product-detail", slug, country.code],
    queryFn: async () => {
      try {
        const bulkRes = await Api.b2b.getBulkProductById(slug);
        if (bulkRes && (bulkRes.id || bulkRes.name)) {
          return bulkRes?.data || bulkRes;
        }
      } catch (e) {
        // Fallback
      }
      return Api.catalog.getProductBySlug(slug);
    },
  });

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(10);

  // Reconstitute complete gallery of images and videos
  const gallery = useMemo(() => {
    if (!product) return [];
    const list = [];

    if (Array.isArray(product.images) && product.images.length > 0) {
      product.images.forEach((img) => {
        let u = null;
        if (typeof img === "string") {
          u = img;
        } else if (img) {
          u = img.url || img.mediaAsset?.url || img.mediaAssetId || img.file?.url;
        }
        if (u) list.push(formatImageUrl(u));
      });
    }

    if (list.length === 0) {
      const fallback = resolveProductImageUrl(product);
      if (fallback) list.push(fallback);
    }

    return list;
  }, [product]);

  const targetCountryCode = "IN";
  const variants =
    product && Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants.filter((v) => v.isActive !== false)
      : [];
  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;

  const activeCp = activeVariant
    ? activeVariant.countryPrices?.find(
        (p) => p.countryCode?.toUpperCase() === "IN" && p.isAvailable !== false
      ) || activeVariant.countryPrices?.[0]
    : product?.countryPrices?.find(
        (p) => p.countryCode?.toUpperCase() === "IN" && p.isAvailable !== false
      ) || product?.countryPrices?.[0];

  const activeMoq = Math.max(
    1,
    Number(activeCp?.moq ?? product?.minOrderQuantity ?? product?.moq ?? 1) || 1
  );

  // Sync default quantity to the active variant/product MOQ when product or variant changes
  useEffect(() => {
    if (product) {
      setQuantity(activeMoq);
    }
  }, [product?.id, activeVariant?.id, activeMoq]);

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-16 text-center text-slate-800">
        <h2 className="text-xl font-bold">Wholesale Product Not Found</h2>
        <p className="text-xs text-slate-500 mt-1">The requested wholesale commodity could not be retrieved from the catalog.</p>
        <Link to={ROUTES.B2B.CATALOG} className="mt-4 inline-block">
          <Button variant="primary" size="sm">Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  const currencyCode = "INR";
  const currencySymbol = "₹";

  // Resolve unit price for the active variant or simple product
  const unitPrice = activeVariant
    ? activeCp?.unitPrice !== undefined && activeCp?.unitPrice !== null
      ? Number(activeCp.unitPrice)
      : Number(activeVariant.price ?? activeCp?.tiers?.[0]?.price ?? product?.basePrice ?? 0)
    : activeCp?.unitPrice !== undefined
    ? Number(activeCp.unitPrice)
    : Number(product?.basePrice ?? activeCp?.tiers?.[0]?.price ?? 0);

  const parsedQty = parseInt(quantity, 10);
  const safeQuantity = Number.isNaN(parsedQty) ? 0 : Math.max(0, parsedQty);
  const isBelowMoq = safeQuantity < activeMoq;
  const lineTotal = unitPrice * safeQuantity;
  const activeWeightLabel = activeVariant?.name || (activeVariant?.weight ? `${activeVariant.weight}${activeVariant.weightUnit || "kg"}` : "Standard");
  const activeSku = activeVariant?.sku || product.sku;

  const handleAddToOrderMatrix = () => {
    if (safeQuantity < activeMoq) {
      setQuantity(activeMoq);
      addToast({
        title: "Minimum Order Quantity",
        message: `${product.name} (${activeWeightLabel}) requires at least ${activeMoq} units.`,
        type: "error"
      });
      return;
    }
    // Navigate to Bulk Order Matrix with preselected product and variant
    const variantParam = activeVariant?.id ? `&variantId=${activeVariant.id}` : "";
    const qtyParam = `&quantity=${safeQuantity}`;
    navigate(`${ROUTES.B2B.BULK_ORDER}?productId=${product.id}${variantParam}${qtyParam}`);
    addToast({
      title: "Configured Wholesale Item",
      message: `Added ${product.name} (${activeWeightLabel}) to your bulk order sheet.`,
      type: "success"
    });
  };

  return (
    <div className="space-y-6">
      <Link to={ROUTES.B2B.CATALOG} className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Wholesale Catalog
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Gallery, Identity & Weight Variant Matrix */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header Card with Product Gallery (Images & Videos) & Identity */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6">
            {/* Gallery with Zoom and Video Playback */}
            <ProductGallery
              gallery={gallery}
              selectedImage={selectedImage}
              onSelectImage={setSelectedImage}
              title={product.name}
            />

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold px-2.5 py-1 rounded-lg font-mono">
                  SKU: {activeSku}
                </span>
                {product.brand && (
                  <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-slate-500" /> {product.brand}
                  </span>
                )}
                {product.category && (
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-lg">
                    {product.category}
                  </span>
                )}
                <span className="bg-emerald-100/70 text-[#006B3C] border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-lg font-mono">
                  {variants.length} Weight Options
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                {product.name}
              </h1>

              <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl flex items-center gap-3">
                <Globe2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-xs text-emerald-900 font-medium">
                  Showing wholesale rates in <strong>India</strong> (₹ INR). Single transparent pricing applied.
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Weight Selection Table */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-600" />
                Select Weight &amp; Wholesale Price Option
              </h3>
              <span className="text-xs text-slate-400 font-medium">Click weight to update price</span>
            </div>

            {variants.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {variants.map((v) => {
                  const isSelected = activeVariant?.id === v.id;
                  const cp = v.countryPrices?.find(
                    (p) => p.countryCode?.toUpperCase() === targetCountryCode && p.isAvailable !== false
                  ) || v.countryPrices?.[0];

                  const vPrice = cp?.unitPrice !== undefined ? Number(cp.unitPrice) : Number(cp?.tiers?.[0]?.price || 0);
                  const weightStr = v.name || `${v.weight}${v.weightUnit || "kg"}`;

                  return (
                    <div
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "border-emerald-600 bg-emerald-50/60 shadow-xs"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-extrabold text-slate-900">{weightStr}</span>
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          isSelected ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                        }`}>
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-baseline justify-between">
                        <span className="text-[11px] text-slate-500 uppercase font-semibold">Price:</span>
                        <span className="text-base font-black text-slate-900 font-mono">
                          {formatPrice(vPrice, currencyCode, currencySymbol)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 text-[10px] text-slate-400 font-mono">
                        <span className="truncate">SKU: {v.sku}</span>
                        <span className="font-bold text-emerald-700 shrink-0">
                          MOQ: {Math.max(1, Number(cp?.moq ?? product.minOrderQuantity ?? product.moq ?? 1) || 1)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No weight variants available.</p>
            )}
          </div>

          {/* Description & Specifications */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                Wholesale Commodity Description
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">Verified Commercial Specifications</span>
            </div>

            {product.description ? (
              <div className="prose-sm max-w-none text-slate-700">
                <TiptapViewer content={product.description} />
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2">
                No detailed rich description provided for this wholesale commodity.
              </p>
            )}
          </div>
        </div>

        {/* Right 1 Col: Interactive Wholesale Order Configurator */}
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 text-slate-800 space-y-5 sticky top-24 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-emerald-600" />
              Wholesale Order Configurator
            </h3>

            {/* Selected Weight Display */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Selected Weight Variant:</label>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-slate-900 block">{activeWeightLabel}</span>
                  <span className="text-[10px] text-slate-400 font-mono">SKU: {activeSku}</span>
                </div>
                <Badge variant="green" size="sm">
                  India Market
                </Badge>
              </div>
            </div>

            {/* Quantity Input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 flex justify-between">
                <span>Wholesale Quantity:</span>
                <span className="text-emerald-700 font-mono font-bold">
                  MOQ: {activeMoq} units
                </span>
              </label>
              <input
                type="number"
                min={activeMoq}
                step="1"
                value={quantity}
                onChange={(e) =>
                  setQuantity(
                    e.target.value === ""
                      ? ""
                      : Math.max(0, parseInt(e.target.value, 10) || 0)
                  )
                }
                className={`w-full p-2.5 rounded-xl border bg-white text-slate-900 font-bold text-base focus:outline-none ${
                  isBelowMoq
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-300 focus:border-[#006B3C]"
                }`}
              />
              {isBelowMoq && (
                <p className="text-[11px] font-semibold text-rose-600">
                  Minimum order quantity for {activeWeightLabel} is {activeMoq} units.
                </p>
              )}
            </div>

            {/* Pricing Calculation Box */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Unit Price ({activeWeightLabel})</span>
                <span className="font-bold text-slate-900 font-mono text-sm">
                  {formatPrice(unitPrice, currencyCode, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Minimum Order (MOQ)</span>
                <span className="font-mono font-semibold text-slate-700">{activeMoq} units</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Order Quantity</span>
                <span className="font-semibold text-slate-900">{safeQuantity} units</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline text-sm font-bold text-slate-900">
                <span>Line Total</span>
                <span className="text-xl font-black text-slate-900 font-mono">
                  {formatPrice(lineTotal, currencyCode, currencySymbol)}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-2.5">
              <Button
                variant="primary"
                size="lg"
                disabled={isBelowMoq}
                onClick={handleAddToOrderMatrix}
                className="w-full font-bold shadow-xs cursor-pointer bg-emerald-700 hover:bg-emerald-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                icon={ShoppingCart}
              >
                Add {activeWeightLabel} to Order
              </Button>
              <Link to={ROUTES.B2B.BULK_ORDER} className="block">
                <Button variant="outline" size="sm" className="w-full border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer">
                  Open Bulk Order Matrix
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default B2BProductDetails;
