import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../common/errors/app-error.js";
import { HTTP_STATUS } from "../../constants/http-status.js";
import { MESSAGES } from "../../constants/messages.js";

const orderInclude = {
  items: {
    include: {
      product: {
        include: {
          images: {
            orderBy: { sortOrder: "asc" }
          },
          category: {
            select: { id: true, name: true, slug: true }
          },
          brand: {
            select: { id: true, name: true, slug: true, imageUrl: true }
          }
        }
      },
      variant: true
    }
  },
  addresses: true,
  user: { select: { id: true, email: true, firstName: true, lastName: true } },
  invoices: true,
  shipments: {
    include: {
      warehouse: true,
      items: true
    }
  },
  rateSnapshots: true
};

function formatOrder(order) {
  if (!order) return order;
  const orderNumber = order.metadata?.orderNumber || (order.invoices?.[0]?.invoiceNumber 
    ? `ORD-${order.invoices[0].invoiceNumber.replace(/^INV-/, "")}`
    : `ORD-${order.id.slice(0, 8).toUpperCase()}`);
  const totalNum = Number(order.total || 0);

  const shippingAddressRecord = Array.isArray(order.addresses)
    ? order.addresses.find((a) => a.type === "SHIPPING" || a.type === "DELIVERY") || order.addresses[0] || null
    : order.shippingAddress || null;

  const billingAddressRecord = Array.isArray(order.addresses)
    ? order.addresses.find((a) => a.type === "BILLING") || shippingAddressRecord
    : order.billingAddress || null;

  const shippingAddress = shippingAddressRecord
    ? {
        ...shippingAddressRecord,
        name: shippingAddressRecord.fullName || shippingAddressRecord.name || null,
        streetAddress: shippingAddressRecord.addressLine1 || shippingAddressRecord.streetAddress || null,
        line1: shippingAddressRecord.addressLine1 || shippingAddressRecord.line1 || null,
        line2: shippingAddressRecord.addressLine2 || shippingAddressRecord.line2 || null,
        country: shippingAddressRecord.countryCode || shippingAddressRecord.country || null,
        zip: shippingAddressRecord.postalCode || shippingAddressRecord.zip || null,
      }
    : null;

  const billingAddress = billingAddressRecord
    ? {
        ...billingAddressRecord,
        name: billingAddressRecord.fullName || billingAddressRecord.name || null,
        streetAddress: billingAddressRecord.addressLine1 || billingAddressRecord.streetAddress || null,
        line1: billingAddressRecord.addressLine1 || billingAddressRecord.line1 || null,
        line2: billingAddressRecord.addressLine2 || billingAddressRecord.line2 || null,
        country: billingAddressRecord.countryCode || billingAddressRecord.country || null,
        zip: billingAddressRecord.postalCode || billingAddressRecord.zip || null,
      }
    : null;

  return {
    ...order,
    orderNumber,
    shippingAddress,
    billingAddress,
    total: totalNum,
    totalAmount: totalNum,
    subtotal: Number(order.subtotal || 0),
    tax: Number(order.tax || 0),
    shippingCharges: Number(order.shippingCharges || 0),
    discount: Number(order.discount || 0),
    shippingMethod: order.shippingMethod || null,
    shippingCarrier: order.shippingCarrier || null,
    shippingRateId: order.shippingRateId || null,
    shipments: order.shipments || []
  };
}

export async function createOrder(userId, {
  countryId,
  currencyCode,
  shippingAddress,
  billingAddress,
  items: directItems,
  shippingCharges = 0,
  tax = 0,
  discount = 0
}) {
  if (!shippingAddress) {
    throw new AppError(MESSAGES.SHIPPING_ADDRESS_REQUIRED, HTTP_STATUS.BAD_REQUEST, "SHIPPING_ADDRESS_REQUIRED");
  }

  // Reject negative financial parameters
  if (Number(shippingCharges) < 0 || Number(tax) < 0 || Number(discount) < 0) {
    throw new AppError("Financial values cannot be negative", HTTP_STATUS.BAD_REQUEST, "INVALID_FINANCIAL_INPUT");
  }

  // Resolve country by ID or code
  const targetCountry = await prisma.country.findFirst({
    where: {
      OR: [
        { id: countryId },
        { code: countryId?.toUpperCase?.() || "" },
        ...(shippingAddress.countryCode ? [{ code: shippingAddress.countryCode.toUpperCase() }] : [])
      ]
    }
  });

  const resolvedCountryId = targetCountry?.id || countryId;
  const resolvedCurrencyCode = currencyCode || "INR";

  const billing = billingAddress ?? shippingAddress;
  const addressData = (address, type) => ({
    type,
    fullName: address.fullName,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2 ?? null,
    city: address.city,
    state: address.state ?? null,
    postalCode: address.postalCode,
    countryCode: address.countryCode || targetCountry?.code || "IN"
  });

  const result = await prisma.$transaction(async (tx) => {
    let cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: { include: { product: true, variant: true } }
      }
    });

    // If server-side cart is empty but client passed items in the request, automatically populate cart items
    if ((!cart || !cart.items.length) && Array.isArray(directItems) && directItems.length > 0) {
      if (!cart) {
        cart = await tx.cart.create({ data: { userId } });
      }
      for (const it of directItems) {
        const pId = it.productId || it.id;
        const vId = it.variantId || null;
        if (!pId) continue;
        const existing = await tx.cartItem.findFirst({ where: { cartId: cart.id, productId: pId, variantId: vId } });
        if (existing) {
          await tx.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + (it.quantity || 1) } });
        } else {
          await tx.cartItem.create({ data: { cartId: cart.id, productId: pId, variantId: vId, quantity: it.quantity || 1 } });
        }
      }
      cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: { include: { product: true, variant: true } }
        }
      });
    }

    if (!cart || !cart.items.length) {
      throw new AppError(MESSAGES.CART_EMPTY, HTTP_STATUS.BAD_REQUEST, "CART_EMPTY");
    }

    let subtotal = new Prisma.Decimal(0);
    const items = [];

    for (const item of cart.items) {
      const product = item.product;
      const variant = item.variant;

      // Single Country 1 Price (India)
      let unitPrice = null;
      if (variant && variant.price !== undefined && variant.price !== null) {
        unitPrice = variant.price;
      } else {
        unitPrice = product.basePrice || new Prisma.Decimal(0);
      }

      const itemTotal = new Prisma.Decimal(unitPrice).mul(item.quantity);
      subtotal = subtotal.add(itemTotal);

      const productName = variant?.name
        ? `${product?.name || "Product"} - ${variant.name}`
        : product?.name || "Product";
      const sku = variant?.sku || product?.sku || null;

      items.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        productName,
        sku,
        unitPrice,
        quantity: item.quantity,
        total: itemTotal
      });
    }

    const numDiscount = new Prisma.Decimal(discount || 0);
    const numShipping = new Prisma.Decimal(shippingCharges || 0);
    const numTax = new Prisma.Decimal(tax || 0);
    const total = subtotal.sub(numDiscount).add(numShipping).add(numTax);

    const { resolveUserOrganization } = await import("../inventory/organization.service.js");
    const { reserveInventory } = await import("../inventory/inventory.service.js");
    const userRecord = await tx.user.findUnique({ where: { id: userId } });
    const org = await resolveUserOrganization(userRecord, tx);

    const order = await tx.order.create({
      data: {
        userId,
        status: "PENDING_PAYMENT",
        organizationId: org.id,
        currencyCode: resolvedCurrencyCode,
        subtotal,
        discount: numDiscount,
        shippingCharges: numShipping,
        tax: numTax,
        total,
        items: { create: items },
        addresses: {
          create: [addressData(shippingAddress, "SHIPPING"), addressData(billing, "BILLING")]
        }
      },
      include: orderInclude
    });

    // Reserve stock atomically for the order
    await reserveInventory({
      organizationId: org.id,
      items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      orderId: order.id,
      userId,
      tx
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  });

  try {
    const { issueInvoiceForOrder } = await import("../invoice/invoice.service.js");
    await issueInvoiceForOrder({ orderId: result.id });
  } catch (err) {
    console.warn("Auto-invoice generation on order creation deferred:", err.message);
  }

  import("../../email/email.service.js")
    .then(({ sendOrderBookedEmail }) =>
      sendOrderBookedEmail({
        email: result.user?.email,
        firstName: result.user?.firstName,
        order: result,
      })
    )
    .catch((emailErr) => console.warn("[Email] Order booked email failed:", emailErr.message));

  return formatOrder(result);
}

export async function listOrders({ userId, page, limit, skip, status }) {
  const where = { ...(userId ? { userId } : {}), ...(status ? { status } : {}) };
  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: orderInclude }),
    prisma.order.count({ where })
  ]);
  return { items: items.map(formatOrder), total };
}

export async function getOrderById(id, userId = null) {
  const order = await prisma.order.findFirst({ where: { id, ...(userId ? { userId } : {}) }, include: orderInclude });
  if (!order) throw new AppError(MESSAGES.ORDER_NOT_FOUND, HTTP_STATUS.NOT_FOUND, "ORDER_NOT_FOUND");
  return formatOrder(order);
}

export async function updateStatus(id, status) {
  const existingOrder = await getOrderById(id);
  const updated = await prisma.order.update({ where: { id }, data: { status }, include: orderInclude });

  if (status === "CANCELLED" && existingOrder.inventoryReserved && !existingOrder.inventoryDeducted) {
    try {
      const { releaseInventory } = await import("../inventory/inventory.service.js");
      const { resolveUserOrganization } = await import("../inventory/organization.service.js");
      const org = await resolveUserOrganization(existingOrder.user);
      await releaseInventory({
        organizationId: existingOrder.organizationId || org.id,
        orderId: id,
        reason: "Order status updated to CANCELLED"
      });
    } catch (err) {
      console.warn("Could not release inventory reservation for cancelled order:", err.message);
    }
  }

  // Synchronize invoice lifecycle status with the new order status
  try {
    const { syncInvoiceStatus } = await import("../invoice/invoice.service.js");
    await syncInvoiceStatus({
      orderId: id,
      orderStatus: status,
      paymentStatus: existingOrder.inventoryDeducted ? (status === "CANCELLED" ? "REFUNDED" : "PAID") : null
    });
  } catch (invErr) {
    console.warn("[Invoice] Could not sync invoice status on order update:", invErr.message);
  }

  if (existingOrder.status !== status) {
    const recipientEmail = updated.user?.email || existingOrder.user?.email;
    const recipientName = updated.user?.firstName || existingOrder.user?.firstName;
    import("../../email/email.service.js")
      .then(({ sendOrderStatusChangedEmail }) =>
        sendOrderStatusChangedEmail({
          email: recipientEmail,
          firstName: recipientName,
          orderId: id,
          orderNumber: updated.orderNumber,
          status,
          previousStatus: existingOrder.status,
          trackingNumber: updated.trackingNumber || null,
          trackingUrl: updated.trackingUrl || null,
        })
      )
      .catch((emailErr) => console.warn("[Email] Order status email failed:", emailErr.message));
  }

  return formatOrder(updated);
}

export async function deleteOrder(id) {
  await getOrderById(id);
  return prisma.order.delete({ where: { id } });
}
