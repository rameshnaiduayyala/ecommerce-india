import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/app-error.js";
import { HTTP_STATUS } from "../../constants/http-status.js";
import { MESSAGES } from "../../constants/messages.js";

async function ensureProduct(productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError(MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND, "PRODUCT_NOT_FOUND");
  return product;
}

async function ensureVariant(productId, variantId) {
  const variant = await prisma.productVariant.findFirst({ where: { id: variantId, productId } });
  if (!variant) throw new AppError(MESSAGES.VARIANT_NOT_FOUND, HTTP_STATUS.NOT_FOUND, "VARIANT_NOT_FOUND");
  return variant;
}

export async function listProductPricing(productId) {
  const product = await ensureProduct(productId);
  return [
    {
      id: `price_${product.id}`,
      countryId: "in",
      country: { name: "India", currency: { code: "INR", symbol: "₹" } },
      price: product.price,
      oldPrice: product.oldPrice,
      stock: product.stock,
      isAvailable: product.isActive
    }
  ];
}

export async function upsertProductPricing(productId, input) {
  await ensureProduct(productId);
  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(input.price !== undefined && { price: input.price, basePrice: input.price }),
      ...(input.oldPrice !== undefined && { oldPrice: input.oldPrice }),
      ...(input.stock !== undefined && { stock: input.stock })
    }
  });

  return {
    id: `price_${updated.id}`,
    countryId: "in",
    country: { name: "India", currency: { code: "INR", symbol: "₹" } },
    price: updated.price,
    oldPrice: updated.oldPrice,
    stock: updated.stock,
    isAvailable: updated.isActive
  };
}

export async function deleteProductPricing(productId, countryId) {
  await ensureProduct(productId);
  return prisma.product.update({
    where: { id: productId },
    data: { price: null, oldPrice: null }
  });
}

export async function listVariantPricing(productId, variantId) {
  const variant = await ensureVariant(productId, variantId);
  return [
    {
      id: `price_${variant.id}`,
      countryId: "in",
      country: { name: "India", currency: { code: "INR", symbol: "₹" } },
      price: variant.price,
      oldPrice: variant.oldPrice,
      stock: variant.stock,
      isAvailable: variant.isActive
    }
  ];
}

export async function upsertVariantPricing(productId, variantId, input) {
  await ensureVariant(productId, variantId);
  const updated = await prisma.productVariant.update({
    where: { id: variantId },
    data: {
      ...(input.price !== undefined && { price: input.price }),
      ...(input.oldPrice !== undefined && { oldPrice: input.oldPrice }),
      ...(input.stock !== undefined && { stock: input.stock })
    }
  });

  return {
    id: `price_${updated.id}`,
    countryId: "in",
    country: { name: "India", currency: { code: "INR", symbol: "₹" } },
    price: updated.price,
    oldPrice: updated.oldPrice,
    stock: updated.stock,
    isAvailable: updated.isActive
  };
}

export async function deleteVariantPricing(productId, variantId, countryId) {
  await ensureVariant(productId, variantId);
  return prisma.productVariant.update({
    where: { id: variantId },
    data: { price: null, oldPrice: null }
  });
}
