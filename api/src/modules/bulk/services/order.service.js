import { prisma } from "../../../config/prisma.js";
import { getPagination } from "../../../common/utils/pagination.js";
import { HTTP_STATUS } from "../../../constants/http-status.js";
import { getBusinessForUser } from "../lib/business.repository.js";
import { resolvePrice } from "../lib/pricing.js";
import { money } from "../lib/money.js";
import { orderInclude } from "../lib/db-includes.js";
import { fail } from "../lib/errors.js";

/** Generates a unique bulk order number based on timestamp + random suffix. */
function generateOrderNumber() {
  return `BULK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export async function create(userId, input) {
  // Validate and reject negative financial inputs upfront
  if (
    (input.shippingCharges !== undefined && Number(input.shippingCharges) < 0) ||
    (input.tax !== undefined && Number(input.tax) < 0) ||
    (input.discount !== undefined && Number(input.discount) < 0)
  ) {
    fail("Financial values cannot be negative", "INVALID_FINANCIAL_INPUT", HTTP_STATUS.BAD_REQUEST);
  }

  const business = await getBusinessForUser(userId, { approved: true });

  // Resolve line items — from explicit input or from the business cart
  let orderItems = [];
  if (Array.isArray(input.items) && input.items.length > 0) {
    orderItems = input.items;
  } else {
    const cart = await prisma.bulkCart.findUnique({
      where: { businessId: business.id },
      include: { items: true }
    });
    if (!cart?.items.length) {
      fail("Bulk cart or order items is empty", "BULK_CART_EMPTY", HTTP_STATUS.BAD_REQUEST);
    }
    orderItems = cart.items;
  }

  const targetCountryCode = (input.countryCode || "IN").toUpperCase();

  // Resolve pricing for every line item
  const resolved = [];
  for (const item of orderItems) {
    resolved.push({
      item,
      ...(await resolvePrice(item.productId, item.variantId, targetCountryCode, item.quantity))
    });
  }

  // Calculate totals authoritatively on the server
  const subtotal = Math.round(resolved.reduce((sum, r) => sum + r.total, 0) * 100) / 100;
  const discount = 0;

  // Server-side shipping calculation:
  // For wholesale bulk orders, orders over 2000 in subtotal qualify for complimentary commercial freight.
  // Otherwise standard commercial freight rate (₹150) applies.
  const shippingCharges = subtotal >= 2000 ? 0 : 150;

  // Server-side tax calculation: Always 0 tax (tax-free ecommerce for India)
  const tax = 0;

  const total = Math.round((subtotal - discount + shippingCharges + tax) * 100) / 100;

  const order = await prisma.$transaction(
    async (tx) => {
      // Verify and decrement stock inside a serialised transaction
      for (const r of resolved) {
        if (r.variant?.id) {
          const currentVariant = await tx.bulkProductVariant.findUnique({
            where: { id: r.variant.id }
          });
          if (currentVariant) {
            if (currentVariant.stock < r.item.quantity) {
              fail("Stock changed; please review your cart", "BULK_STOCK_CHANGED", HTTP_STATUS.CONFLICT);
            }
            await tx.bulkProductVariant.update({
              where: { id: r.variant.id },
              data: { stock: { decrement: r.item.quantity } }
            });
          }
        } else if (r.product?.id) {
          const currentProduct = await tx.bulkProduct.findUnique({
            where: { id: r.product.id }
          });
          if (currentProduct) {
            if (currentProduct.stock < r.item.quantity) {
              fail("Stock changed; please review your cart", "BULK_STOCK_CHANGED", HTTP_STATUS.CONFLICT);
            }
            await tx.bulkProduct.update({
              where: { id: r.product.id },
              data: { stock: { decrement: r.item.quantity } }
            });
          }
        }
      }

      const shippingAddress = input.shippingAddress || {
        contactName: business.contactPersonName || business.businessName || "Bulk Procurement",
        phone: business.businessPhone || "+91-9876543210",
        addressLine1: business.address || "Corporate Office HQ",
        city: "Mumbai",
        postalCode: "400001",
        countryCode: targetCountryCode
      };

      return tx.bulkOrder.create({
        data: {
          orderNumber: generateOrderNumber(),
          businessId: business.id,
          countryCode: targetCountryCode,
          currencyCode: resolved[0]?.price?.currencyCode || "INR",
          razorpayOrderId: input.razorpayOrderId ?? null,
          razorpayPaymentId: input.razorpayPaymentId ?? null,
          razorpaySignature: input.razorpaySignature ?? null,
          subtotal,
          discount,
          shippingCharges,
          tax,
          total,
          shippingAddress,
          items: {
            create: resolved.map((r) => {
              const variantWeight = r.variant?.weight ?? r.variant?.attributes?.weight ?? null;
              const variantWeightUnit = r.variant?.weightUnit ?? r.variant?.attributes?.unit ?? "kg";
              const img = r.product.images?.[0]?.url || r.product.images?.[0]?.mediaAssetId || null;

              return {
                productId: r.product.id,
                variantId: r.variant?.id ?? null,
                productName: r.product.name,
                description: r.product.description ?? null,
                sku: r.variant?.sku ?? r.product.sku,
                weight: variantWeight,
                weightUnit: variantWeightUnit,
                imageUrl: img,
                quantity: r.item.quantity,
                unitPrice: r.unitPrice,
                appliedTier: r.tier ? {
                  minQuantity: r.tier.minQuantity,
                  maxQuantity: r.tier.maxQuantity,
                  price: r.unitPrice
                } : null,
                currencyCode: r.price?.currencyCode || "INR",
                countryCode: targetCountryCode,
                total: r.total
              };
            })
          }
        },
        include: orderInclude
      });
    },
    {
      maxWait: 10000, // 10 seconds to acquire connection from pooler
      timeout: 30000  // 30 seconds transaction execution window for Neon
    }
  );

  // Non-fatal cart cleanup after successful checkout
  try {
    const existingCart = await prisma.bulkCart.findUnique({
      where: { businessId: business.id }
    });
    if (existingCart?.id) {
      await prisma.bulkCartItem.deleteMany({ where: { cartId: existingCart.id } });
    }
  } catch {
    // Cart cleanup is best-effort — do not fail the order
  }

  import("../../../email/email.service.js")
    .then(({ sendOrderBookedEmail }) =>
      sendOrderBookedEmail({
        email: business.businessEmail,
        firstName: business.contactPersonName,
        order,
        isBulk: true,
      })
    )
    .catch((emailErr) => console.warn("[Email] Bulk order booked email failed:", emailErr.message));

  return order;
}

export async function list(userId, query = {}, admin = false) {
  const business = admin ? null : await getBusinessForUser(userId, { approved: true });
  const { page, limit, skip } = getPagination(query);

  const where = {
    ...(business ? { businessId: business.id } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.countryCode ? { countryCode: query.countryCode.toUpperCase() } : {}),
    ...(query.search
      ? {
          OR: [
            { orderNumber: { contains: query.search, mode: "insensitive" } },
            { business: { businessName: { contains: query.search, mode: "insensitive" } } }
          ]
        }
      : {})
  };

  const [items, total] = await prisma.$transaction([
    prisma.bulkOrder.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: orderInclude
    }),
    prisma.bulkOrder.count({ where })
  ]);

  return { items, total, page, limit };
}

export async function getById(userId, id, admin = false) {
  const business = admin ? null : await getBusinessForUser(userId, { approved: true });
  const order = await prisma.bulkOrder.findFirst({
    where: { id, ...(business ? { businessId: business.id } : {}) },
    include: orderInclude
  });
  return order ?? fail("Bulk order not found", "BULK_ORDER_NOT_FOUND");
}
