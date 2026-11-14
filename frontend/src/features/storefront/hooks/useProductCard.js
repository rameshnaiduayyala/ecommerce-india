import { useState, useMemo } from "react";
import { useCountryStore } from "@/stores/country.store.js";
import { useCartStore } from "@/stores/cart.store.js";
import { useWishlistStore } from "@/stores/wishlist.store.js";
import { useUIStore } from "@/stores/ui.store.js";
import { resolveProductImageUrl } from "@/utils/image.js";

/** Resolves price: 1 Country (India), 1 single price */
function resolvePrice(product, _countryCode, activeVariant = null) {
  if (!product) return { price: 0, originalPrice: 0, discount: 0 };

  const targetVariant =
    activeVariant ||
    (Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants[0]
      : null);

  // Single price for India (INR / ₹)
  const resolvedUnit =
    targetVariant?.price ??
    product.basePrice ??
    product.price ??
    0;

  const resolvedOld =
    targetVariant?.oldPrice ??
    product.oldPrice ??
    product.mrp ??
    0;

  const price = Number(resolvedUnit) || 0;
  const originalPrice =
    Number(resolvedOld) > price
      ? Number(resolvedOld)
      : price > 0 && product.discount
      ? Math.round(price / (1 - product.discount / 100))
      : 0;

  const discount =
    originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : product.discount || 0;

  return { price, originalPrice, discount };
}

/**
 * Shared hook for all product card variants.
 * Provides: live pricing, real ratings, stock status, cart, wishlist persistence, and stepper logic.
 */
export function useProductCard(product) {
  const { country } = useCountryStore();
  const { addItem, openCart } = useCartStore();
  const { isInWishlist, toggleWishlist } = useWishlistStore();
  const { addToast } = useUIStore();

  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product?.variants?.[0]?.id || null
  );

  const productId = product?.id || product?._id;
  const wishlisted = useMemo(() => isInWishlist(productId), [isInWishlist, productId]);

  const isVariable =
    product?.type === "VARIABLE" ||
    (Array.isArray(product?.variants) && product.variants.length > 1);

  const selectedVariantObj = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) ||
      product.variants[0]
    );
  }, [product, selectedVariantId]);

  const { price, originalPrice, discount } = resolvePrice(
    product,
    country.code,
    selectedVariantObj
  );
  const productImage = resolveProductImageUrl(product);
  const effectiveBadge = product?.badge || null;

  // Real inventory & stock resolution
  const stockCount = useMemo(() => {
    if (selectedVariantObj) {
      return (
        selectedVariantObj.stock_quantity ??
        selectedVariantObj.stock ??
        product?.stockQuantity ??
        product?.stock ??
        100
      );
    }
    return (
      product?.stockQuantity ??
      product?.stock ??
      product?.inventoryCount ??
      100
    );
  }, [selectedVariantObj, product]);

  const isOutOfStock = stockCount !== null && stockCount <= 0;

  // Real rating without dummy fallback values
  const rating = product?.rating ?? product?.avgRating ?? null;
  const reviewCount = product?.reviewsCount ?? product?.reviews ?? 0;

  // Real subtitle/specs without fake text
  const subtitle =
    product?.specs ||
    product?.subtitle ||
    product?.shortDescription ||
    (product?.description && product.description.length < 90 ? product.description : null);

  const handleAddToCart = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (isOutOfStock) return;

    setAddingToCart(true);

    const variantId = selectedVariantObj?.id || null;
    const variantLabel =
      selectedVariantObj?.name ||
      selectedVariantObj?.variant_name ||
      (selectedVariantObj?.attributes && typeof selectedVariantObj.attributes === "object"
        ? Object.values(selectedVariantObj.attributes).filter(Boolean).join(" / ")
        : null);

    const itemName = variantLabel ? `${product?.name} - ${variantLabel}` : product?.name;
    const cartItemId = variantId ? `${productId}_${variantId}` : productId;

    addItem({
      id: cartItemId,
      productId: productId,
      variantId: variantId,
      name: itemName,
      slug: product?.slug,
      price,
      mrp: originalPrice,
      quantity,
      image: productImage,
      sku: selectedVariantObj?.sku || product?.sku,
    });

    addToast({
      title: "Added to Cart",
      message: `${quantity}× ${itemName} added to cart.`,
      type: "success",
    });

    setTimeout(() => {
      setAddingToCart(false);
      openCart();
    }, 600);
  };

  const handleStepQuantity = (e, delta) => {
    e?.preventDefault();
    e?.stopPropagation();
    setQuantity((q) => Math.max(1, q + delta));
  };

  const handleWishlist = (e) => {
    e?.preventDefault();
    e?.stopPropagation();
    toggleWishlist({
      id: productId,
      name: product?.name,
      slug: product?.slug,
      price,
      originalPrice,
      image: productImage,
    });
  };

  return {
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
    selectedVariantId: selectedVariantObj?.id || null,
    setSelectedVariantId,
    rating,
    reviewCount,
    subtitle,
    handleAddToCart,
    handleStepQuantity,
    handleWishlist,
  };
}

export default useProductCard;
