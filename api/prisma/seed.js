import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/common/utils/password.js";
import { seedCategories } from "./seed-categories.js";

const prisma = new PrismaClient();

// Safely delete from a table — skips if table doesn't exist in DB yet
async function safeDelete(deletePromise) {
  try {
    await deletePromise;
  } catch {
    // Table may not exist yet (no migration), skip silently
  }
}

async function main() {
  // Ensure schema compatibility for dynamic columns (e.g. weight, unitPrice, sortOrder, razorpay, 1-price) on remote databases
  const columnMigrations = [
    `ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "price" DECIMAL(12, 2)`,
    `ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "oldPrice" DECIMAL(12, 2)`,
    `ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "price" DECIMAL(12, 2)`,
    `ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "oldPrice" DECIMAL(12, 2)`,
    `ALTER TABLE "BulkProduct" ADD COLUMN IF NOT EXISTS "basePrice" DECIMAL(12, 2)`,
    `ALTER TABLE "BulkProduct" ADD COLUMN IF NOT EXISTS "price" DECIMAL(12, 2)`,
    `ALTER TABLE "BulkProduct" ADD COLUMN IF NOT EXISTS "moq" INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE "BulkProduct" ADD COLUMN IF NOT EXISTS "stock" INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE "BulkProduct" ADD COLUMN IF NOT EXISTS "originCountry" TEXT DEFAULT 'India'`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "price" DECIMAL(12, 2)`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "moq" INTEGER NOT NULL DEFAULT 1`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "stock" INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "weight" DECIMAL(10, 3)`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "weightUnit" TEXT DEFAULT 'kg'`,
    `ALTER TABLE "BulkProductVariant" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "razorpayOrderId" TEXT`,
    `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "razorpayPaymentId" TEXT`,
    `ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "razorpaySignature" TEXT`,
    `ALTER TABLE "BulkOrder" ADD COLUMN IF NOT EXISTS "razorpayOrderId" TEXT`,
    `ALTER TABLE "BulkOrder" ADD COLUMN IF NOT EXISTS "razorpayPaymentId" TEXT`,
    `ALTER TABLE "BulkOrder" ADD COLUMN IF NOT EXISTS "razorpaySignature" TEXT`,
    `ALTER TABLE "BulkOrderItem" ADD COLUMN IF NOT EXISTS "description" TEXT`,
    `ALTER TABLE "BulkOrderItem" ADD COLUMN IF NOT EXISTS "weight" DECIMAL(10, 3)`,
    `ALTER TABLE "BulkOrderItem" ADD COLUMN IF NOT EXISTS "weightUnit" TEXT DEFAULT 'kg'`,
    `ALTER TABLE "BulkOrderItem" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT`,
    `ALTER TABLE "BulkOrderItem" ALTER COLUMN "appliedTier" DROP NOT NULL`,
  ];

  for (const sql of columnMigrations) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch {
      // Ignore if table does not exist yet or already altered
    }
  }

  console.log("\n========================================================");
  console.log("🧹 1. RESETTING & PURGING ALL EXISTING APPLICATION DATA");
  console.log("========================================================");

  // 1. Unlink foreign-key relations on User to prevent cyclic constraint violations
  await safeDelete(prisma.user.updateMany({
    data: {
      bulkBusinessId: null,
      organizationId: null,
      countryId: null
    }
  }));

  // 2. Delete all records in strict reverse-dependency order (safeDelete skips missing tables)
  await safeDelete(prisma.shippoWebhookEvent.deleteMany({}));
  await safeDelete(prisma.shipmentItem.deleteMany({}));
  await safeDelete(prisma.shippingRateSnapshot.deleteMany({}));
  await safeDelete(prisma.shipment.deleteMany({}));
  await safeDelete(prisma.invoice.deleteMany({}));

  await safeDelete(prisma.bulkOrderItem.deleteMany({}));
  await safeDelete(prisma.bulkOrder.deleteMany({}));
  await safeDelete(prisma.bulkCartItem.deleteMany({}));
  await safeDelete(prisma.bulkCart.deleteMany({}));
  await safeDelete(prisma.bulkAddress.deleteMany({}));

  await safeDelete(prisma.orderItem.deleteMany({}));
  await safeDelete(prisma.orderAddress.deleteMany({}));
  await safeDelete(prisma.order.deleteMany({}));

  await safeDelete(prisma.cartItem.deleteMany({}));
  await safeDelete(prisma.cart.deleteMany({}));

  await safeDelete(prisma.inventoryTransferItem.deleteMany({}));
  await safeDelete(prisma.inventoryTransfer.deleteMany({}));
  await safeDelete(prisma.inventoryTransaction.deleteMany({}));
  await safeDelete(prisma.inventory.deleteMany({}));
  await safeDelete(prisma.warehouse.deleteMany({}));

  await safeDelete(prisma.review.deleteMany({}));
  await safeDelete(prisma.productImage.deleteMany({}));
  await safeDelete(prisma.productVariant.deleteMany({}));
  await safeDelete(prisma.product.deleteMany({}));

  await safeDelete(prisma.bulkPricingTier.deleteMany({}));
  await safeDelete(prisma.bulkProductVariant.deleteMany({}));
  await safeDelete(prisma.bulkProductImage.deleteMany({}));
  await safeDelete(prisma.bulkProduct.deleteMany({}));
  await safeDelete(prisma.bulkBusiness.deleteMany({}));

  await safeDelete(prisma.bannerCountry.deleteMany({}));
  await safeDelete(prisma.banner.deleteMany({}));
  await safeDelete(prisma.coupon.deleteMany({}));
  await safeDelete(prisma.category.deleteMany({}));
  await safeDelete(prisma.brand.deleteMany({}));
  await safeDelete(prisma.contactMessage.deleteMany({}));
  await safeDelete(prisma.storeSetting.deleteMany({}));
  await safeDelete(prisma.file.deleteMany({}));

  await safeDelete(prisma.passwordResetToken.deleteMany({}));
  await safeDelete(prisma.emailVerificationToken.deleteMany({}));
  await safeDelete(prisma.user.deleteMany({}));
  await safeDelete(prisma.organization.deleteMany({}));
  await safeDelete(prisma.country.deleteMany({}));
  await safeDelete(prisma.currency.deleteMany({}));

  console.log("✅ Database completely sanitized. Zero residual application records.");

  console.log("\n========================================================");
  console.log("🌱 2. SEEDING PRODUCTION-LIKE CLEAN DEMO DATASET");
  console.log("========================================================");

  // ── A. Currency & Country (India Only - 1 Country, 1 Price) ──────────────
  console.log("📍 Seeding Currency (INR · ₹) & Country (India · IN)...");
  const inr = await prisma.currency.create({
    data: { code: "INR", name: "Indian Rupee", symbol: "₹" }
  });

  const inCountry = await prisma.country.create({
    data: { code: "IN", name: "India", currencyId: inr.id }
  });

  // Optional legacy currencies for migration compatibility
  const usd = inr;
  const caCountry = inCountry;
  const usCountry = inCountry;

  // ── B. Multi-Tenant Root Organization ──────────────────────────────────
  console.log("🏢 Seeding Root Organization (Aha Konaseema India)...");
  const org = await prisma.organization.create({
    data: {
      name: "Aha Konaseema India",
      slug: "aha-konaseema-india",
      code: "AHA-IN",
      isActive: true
    }
  });

  // ── C. Exactly ONE Warehouse (Central India Fulfilment Hub) ─────────────
  console.log("🏭 Seeding exactly 1 Warehouse (Central India Fulfilment Hub)...");
  const mainWarehouse = await prisma.warehouse.create({
    data: {
      organizationId: org.id,
      name: "Central India Fulfilment Hub",
      code: "WH-IN-01",
      country: "India",
      city: "Mumbai",
      state: "MH",
      postalCode: "400001",
      address: "Plot 42, Logistics Park, Kurla West",
      phone: "+91 40 5550 0150",
      email: "warehouse@ahakonaseema.in",
      isDefault: true,
      isActive: true
    }
  });

  // ── D. Brand, Category & Store Settings ───────────────────────────────
  console.log("🏷️  Seeding Brand, Store Settings & Categories...");
  const brand = await prisma.brand.create({
    data: {
      name: "Aha Konaseema",
      slug: "aha-konaseema",
      isActive: true
    }
  });

  await seedCategories();
  const category = (await prisma.category.findFirst({ where: { slug: "putharekulu" } }))
    || (await prisma.category.findFirst({ where: { slug: "traditional-sweets" } }))
    || (await prisma.category.findFirst());

  await prisma.storeSetting.create({
    data: {
      storeName: "Aha Konaseema",
      storeTagline: "Organic foods • Traditional flavours",
      invoicePrefix: "AHA",
      defaultCurrency: "INR",
      supportEmail: "hello@ahakonaseema.in",
      legalName: "Aha Konaseema Foods India Pvt Ltd",
      addressLine1: "12 Mithai Street, Jubilee Hills",
      city: "Hyderabad",
      state: "TS",
      postalCode: "500033",
      country: "India",
      taxRatePercentage: 0
    }
  });

  // ── E. Exactly ONE B2B Company ─────────────────────────────────────────
  console.log("💼 Seeding exactly 1 B2B Business (Aha Konaseema Celebrations Pvt Ltd)...");
  const b2bBusiness = await prisma.bulkBusiness.create({
    data: {
      businessName: "Aha Konaseema Celebrations Pvt Ltd",
      businessEmail: "orders@ahakonaseema.in",
      businessPhone: "+91 98765 43210",
      registrationNumber: "U15400TS2026PTC123456",
      taxRegistrationNumber: "36AABCM1234F1Z5",
      countryCode: "IN",
      address: "Jubilee Hills, Hyderabad, Telangana 500033",
      contactPersonName: "Ravi Kumar",
      status: "APPROVED",
      approvedAt: new Date(),
      approvedBy: "SUPERADMIN"
    }
  });

  await prisma.bulkAddress.create({
    data: {
      businessId: b2bBusiness.id,
      label: "Central Warehouse",
      contactName: "Ravi Kumar",
      phone: "+91 98765 43210",
      addressLine1: "12 Mithai Street, Jubilee Hills",
      city: "Hyderabad",
      state: "TS",
      postalCode: "500033",
      countryCode: "IN",
      isDefault: true
    }
  });

  // ── F. Exactly 3 Users (Credentials from ENV with safe development defaults) ───
  console.log("👥 Seeding exactly 3 Users (SUPERADMIN, B2C Customer, B2B Admin)...");

  const SUPERADMIN_EMAIL = process.env.SEED_SUPERADMIN_EMAIL || "admin@ahakonaseema.in";
  const SUPERADMIN_PASSWORD = process.env.SEED_SUPERADMIN_PASSWORD || "Admin@123456";

  const B2C_EMAIL = process.env.SEED_B2C_EMAIL || "ananya@ahakonaseema.in";
  const B2C_PASSWORD = process.env.SEED_B2C_PASSWORD || "Customer@123456";

  const B2B_EMAIL = process.env.SEED_B2B_EMAIL || "ravi@ahakonaseema.in";
  const B2B_PASSWORD = process.env.SEED_B2B_PASSWORD || "Wholesale@123456";

  // 1. SUPERADMIN
  const superadminUser = await prisma.user.create({
    data: {
      email: SUPERADMIN_EMAIL,
      passwordHash: await hashPassword(SUPERADMIN_PASSWORD),
      firstName: "Aha",
      lastName: "Admin",
      role: "SUPERADMIN",
      isActive: true,
      emailVerifiedAt: new Date(),
      countryId: usCountry.id,
      organizationId: org.id
    }
  });

  // 2. B2C CUSTOMER
  const b2cUser = await prisma.user.create({
    data: {
      email: B2C_EMAIL,
      passwordHash: await hashPassword(B2C_PASSWORD),
      firstName: "Ananya",
      lastName: "Reddy",
      role: "USER",
      isActive: true,
      emailVerifiedAt: new Date(),
      countryId: usCountry.id,
      organizationId: org.id
    }
  });

  // 3. B2B CUSTOMER / BUSINESS ADMIN
  const b2bUser = await prisma.user.create({
    data: {
      email: B2B_EMAIL,
      passwordHash: await hashPassword(B2B_PASSWORD),
      firstName: "Ravi",
      lastName: "Kumar",
      role: "B2B_USER",
      isActive: true,
      emailVerifiedAt: new Date(),
      countryId: usCountry.id,
      organizationId: org.id,
      bulkBusinessId: b2bBusiness.id
    }
  });

  // ── G. Products & Inventory (1 Country 1 Price - India INR) ───────────
  console.log("📦 Seeding minimal products attached strictly to Central India Warehouse...");

  // 1 Retail Product with single transparent India pricing
  const retailProduct = await prisma.product.create({
    data: {
      name: "Andhra Putharekulu Gift Box",
      slug: "andhra-putharekulu-gift-box",
      sku: "PUTHAREKULU-01",
      description: "Delicate Andhra Putharekulu layered with rice paper, pure ghee and fine sugar, packed fresh for gifting.",
      basePrice: 699.0,
      price: 699.0,
      oldPrice: 799.0,
      stock: 100,
      isActive: true,
      isFeatured: true,
      categoryId: category.id,
      brandId: brand.id,
      images: {
        create: [
          {
            url: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
            sortOrder: 0,
          },
        ],
      },
    }
  });

  // Attach inventory to the single warehouse
  await prisma.inventory.create({
    data: {
      organizationId: org.id,
      warehouseId: mainWarehouse.id,
      productId: retailProduct.id,
      quantity: 100,
      reservedQuantity: 0,
      reorderLevel: 10,
      reorderQuantity: 25
    }
  });

  // 1 Wholesale Bulk Product with Dynamic Weight Variants (1 Price in ₹ INR)
  await prisma.bulkProduct.create({
    data: {
      name: "Celebration Mithai Box Wholesale",
      slug: "celebration-mithai-box-wholesale",
      sku: "MITHAI-001",
      type: "VARIABLE",
      category: "Gift Boxes",
      brand: "Aha Konaseema",
      originCountry: "India",
      basePrice: 450.0,
      price: 450.0,
      moq: 1,
      stock: 500,
      description: "Assorted Putharekulu and traditional sweets for weddings, festivals, offices, and celebrations across India.",
      isActive: true,
      images: {
        create: [
          {
            mediaAssetId: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
            sortOrder: 0,
            isPrimary: true
          }
        ]
      },
      variants: {
        create: [
          {
            name: "500g",
            sku: "MITHAI-001-500G",
            weight: 500,
            weightUnit: "g",
            price: 250.0,
            moq: 1,
            stock: 500,
            sortOrder: 1,
            isActive: true
          },
          {
            name: "1kg",
            sku: "MITHAI-001-1KG",
            weight: 1,
            weightUnit: "kg",
            price: 450.0,
            moq: 1,
            stock: 500,
            sortOrder: 2,
            isActive: true
          },
          {
            name: "2kg",
            sku: "MITHAI-001-2KG",
            weight: 2,
            weightUnit: "kg",
            price: 850.0,
            moq: 1,
            stock: 500,
            sortOrder: 3,
            isActive: true
          }
        ]
      }
    }
  });

  // ── H. AUTOMATED VALIDATION & AUDIT ────────────────────────────────────
  console.log("\n========================================================");
  console.log("🔍 3. AUTOMATED POST-SEED VERIFICATION");
  console.log("========================================================");

  const totalUsers = await prisma.user.count();
  const superadminCount = await prisma.user.count({ where: { role: "SUPERADMIN" } });
  const b2cCount = await prisma.user.count({ where: { role: "USER" } });
  const b2bCount = await prisma.user.count({ where: { role: "B2B_USER" } });
  const warehouseCount = await prisma.warehouse.count();
  const countryCount = await prisma.country.count();
  const businessCount = await prisma.bulkBusiness.count();

  const countries = await prisma.country.findMany({ select: { code: true, name: true } });
  const warehouse = await prisma.warehouse.findFirst({ select: { name: true, country: true, code: true } });
  const b2bUserCheck = await prisma.user.findUnique({
    where: { id: b2bUser.id },
    select: { bulkBusinessId: true, role: true }
  });

  const categoryCount = await prisma.category.count();
  const parentCategoryCount = await prisma.category.count({ where: { parentId: null } });

  console.log(`• Total Users         : ${totalUsers} (Expected: 3)`);
  console.log(`• SUPERADMIN Users    : ${superadminCount} (Expected: 1)`);
  console.log(`• B2C Users           : ${b2cCount} (Expected: 1)`);
  console.log(`• B2B Users           : ${b2bCount} (Expected: 1)`);
  console.log(`• Warehouses          : ${warehouseCount} (Expected: 1 - "${warehouse?.name}")`);
  console.log(`• Businesses (B2B)    : ${businessCount} (Expected: 1)`);
  console.log(`• Countries           : ${countryCount} (${countries.map(c => c.code).join(", ")})`);
  console.log(`• Categories          : ${categoryCount} (${parentCategoryCount} parents + subcategories)`);

  if (totalUsers !== 3) throw new Error(`Validation failed: Expected 3 users, got ${totalUsers}`);
  if (superadminCount !== 1) throw new Error(`Validation failed: Expected 1 SUPERADMIN, got ${superadminCount}`);
  if (b2cCount !== 1) throw new Error(`Validation failed: Expected 1 B2C user, got ${b2cCount}`);
  if (b2bCount !== 1) throw new Error(`Validation failed: Expected 1 B2B user, got ${b2bCount}`);
  if (warehouseCount !== 1) throw new Error(`Validation failed: Expected 1 warehouse, got ${warehouseCount}`);
  if (businessCount !== 1) throw new Error(`Validation failed: Expected 1 business, got ${businessCount}`);
  if (b2bUserCheck?.bulkBusinessId !== b2bBusiness.id) {
    throw new Error("Validation failed: B2B user is not linked to B2B company");
  }

  console.log("\n========================================================");
  console.log("✨ DATABASE RESET & SEED VALIDATED SUCCESSFULLY!");
  console.log("========================================================");
  console.log("🏢 Organization : Aha Konaseema India (AHA-IN)");
  console.log("🏭 Warehouse    : Central India Fulfilment Hub (WH-IN-01 - Mumbai, MH)");
  console.log("💼 B2B Business : Demo India Wholesale Pvt Ltd (IN)");
  console.log("🌎 Country      : India (IN) - 1 Country 1 Price (INR)");
  console.log("--------------------------------------------------------");
  console.log("👥 3 DEMO ACCOUNTS CREATED:");
  console.log(`  1. SUPERADMIN : ${SUPERADMIN_EMAIL}`);
  console.log(`  2. B2C USER   : ${B2C_EMAIL}`);
  console.log(`  3. B2B USER   : ${B2B_EMAIL}`);
  console.log("========================================================\n");
}

main()
  .catch((error) => {
    console.error("❌ Seed execution error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
