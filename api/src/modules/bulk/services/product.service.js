import { prisma } from "../../../config/prisma.js";
import { getPagination } from "../../../common/utils/pagination.js";
import { slugify } from "../../../common/utils/slug.js";
import { assert } from "../validator.js";
import { productInclude } from "../lib/db-includes.js";
import { fail } from "../lib/errors.js";

// ─── Internal Builders ────────────────────────────────────────────────────────

function buildTiers(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) return undefined;
  return {
    create: tiers.map((t) => ({
      minQuantity: t.minQuantity,
      maxQuantity: t.maxQuantity ?? null,
      price: t.price
    }))
  };
}

function buildVariant(variant, idx = 0) {
  const fallbackCountry = Array.isArray(variant.countryPrices) && variant.countryPrices[0] ? variant.countryPrices[0] : null;
  const directPrice = variant.price !== undefined && variant.price !== null ? variant.price : (fallbackCountry?.unitPrice ?? null);
  const moq = variant.moq ?? fallbackCountry?.moq ?? 1;
  const stock = variant.stock ?? fallbackCountry?.stock ?? 0;
  const tiers = variant.tiers || fallbackCountry?.tiers;

  return {
    name: variant.name ?? (variant.weight ? `${variant.weight}${variant.weightUnit || "kg"}` : null),
    sku: variant.sku,
    weight: variant.weight ?? null,
    weightUnit: variant.weightUnit ?? "kg",
    price: directPrice,
    moq,
    stock,
    sortOrder: variant.sortOrder ?? idx,
    attributes: variant.attributes ?? (variant.weight ? { weight: variant.weight, unit: variant.weightUnit || "kg" } : null),
    isActive: variant.isActive ?? true,
    ...(tiers ? { tiers: buildTiers(tiers) } : {})
  };
}

function buildImages(images) {
  if (!images || !Array.isArray(images)) return undefined;
  const items = images.map((img, idx) => {
    if (typeof img === "string") {
      return {
        mediaAssetId: img,
        sortOrder: idx,
        isPrimary: idx === 0
      };
    }
    return {
      mediaAssetId: img.mediaAssetId || img.url || `img_${idx}`,
      sortOrder: img.sortOrder ?? idx,
      isPrimary: img.isPrimary ?? (idx === 0)
    };
  });
  return { create: items };
}

function buildProductData(input) {
  const hasVariants = Array.isArray(input.variants) && input.variants.length > 0;
  const productType = input.type || (hasVariants ? "VARIABLE" : "SIMPLE");
  const fallbackCountry = Array.isArray(input.countryPrices) && input.countryPrices[0] ? input.countryPrices[0] : null;
  const directPrice = input.price !== undefined && input.price !== null ? input.price : (input.basePrice ?? fallbackCountry?.unitPrice ?? null);
  const moq = input.moq ?? fallbackCountry?.moq ?? 1;
  const stock = input.stock ?? fallbackCountry?.stock ?? 0;
  const tiers = input.tiers || fallbackCountry?.tiers;

  return {
    name: input.name,
    slug: input.slug ?? slugify(input.name),
    sku: input.sku ?? null,
    description: input.description ?? null,
    category: input.category ?? null,
    brand: input.brand ?? null,
    originCountry: input.originCountry ?? "India",
    basePrice: input.basePrice ?? directPrice,
    price: directPrice,
    moq,
    stock,
    type: productType,
    isActive: input.isActive ?? true,
    ...(input.images ? { images: buildImages(input.images) } : {}),
    ...(tiers ? { tiers: buildTiers(tiers) } : {}),
    ...(hasVariants
      ? { variants: { create: input.variants.map((v, idx) => buildVariant(v, idx)) } }
      : {})
  };
}

// ─── Public Service Functions ─────────────────────────────────────────────────

export async function list(query = {}) {
  const isAll = query.all === true || query.all === "true" || Number(query.limit) >= 1000;
  const pagination = isAll ? null : getPagination(query);
  const page = pagination?.page ?? 1;
  const limit = pagination?.limit ?? (isAll ? 1000 : 20);
  const skip = pagination?.skip ?? 0;

  const where = {
    deletedAt: null,
    ...(query.isActive === undefined ? { isActive: true } : { isActive: query.isActive }),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { sku: { contains: query.search, mode: "insensitive" } },
            { slug: { contains: query.search, mode: "insensitive" } },
            { category: { contains: query.search, mode: "insensitive" } },
            { brand: { contains: query.search, mode: "insensitive" } }
          ]
        }
      : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.category ? { category: { equals: query.category, mode: "insensitive" } } : {}),
    ...(query.brand ? { brand: { equals: query.brand, mode: "insensitive" } } : {})
  };

  const [items, total] = await prisma.$transaction([
    prisma.bulkProduct.findMany({
      where,
      ...(isAll ? {} : { skip, take: limit }),
      orderBy: { createdAt: "desc" },
      include: productInclude
    }),
    prisma.bulkProduct.count({ where })
  ]);

  return { items, total, page, limit: isAll ? total : limit };
}

export async function getById(idOrSlug) {
  const item = await prisma.bulkProduct.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      deletedAt: null
    },
    include: productInclude
  });
  return item ?? fail("Bulk product not found", "BULK_PRODUCT_NOT_FOUND");
}

export async function create(input) {
  const hasVariants = Array.isArray(input.variants) && input.variants.length > 0;
  if (!input.type) {
    input.type = hasVariants ? "VARIABLE" : "SIMPLE";
  }

  assert(
    input.type !== "SIMPLE" || !hasVariants,
    "Simple bulk products cannot have variants",
    "INVALID_BULK_PRODUCT_VARIANTS"
  );
  assert(
    input.type !== "VARIABLE" || hasVariants,
    "Variable bulk products require variants",
    "VARIABLE_BULK_PRODUCT_REQUIRES_VARIANTS"
  );

  return prisma.bulkProduct.create({
    data: buildProductData(input),
    include: productInclude
  });
}

export async function update(id, input) {
  await getById(id);

  const data = { ...input };
  delete data.images;
  delete data.countryPrices;
  delete data.variants;
  delete data.tiers;

  if (input.slug === undefined && input.name) data.slug = slugify(input.name);
  if (input.images) {
    const built = buildImages(input.images);
    data.images = { deleteMany: {}, ...(built || { create: [] }) };
  }
  const fallbackCountry = Array.isArray(input.countryPrices) && input.countryPrices[0] ? input.countryPrices[0] : null;
  if (fallbackCountry) {
    if (data.price === undefined && fallbackCountry.unitPrice !== undefined) data.price = fallbackCountry.unitPrice;
    if (data.moq === undefined && fallbackCountry.moq !== undefined) data.moq = fallbackCountry.moq;
    if (data.stock === undefined && fallbackCountry.stock !== undefined) data.stock = fallbackCountry.stock;
  }
  const tiers = input.tiers || fallbackCountry?.tiers;
  if (tiers) {
    data.tiers = { deleteMany: {}, ...(buildTiers(tiers) || { create: [] }) };
  }
  if (input.variants) {
    data.type = "VARIABLE";
    data.variants = { deleteMany: {}, create: input.variants.map((v, idx) => buildVariant(v, idx)) };
  }

  return prisma.bulkProduct.update({ where: { id }, data, include: productInclude });
}

export async function remove(id) {
  await getById(id);
  return prisma.bulkProduct.update({
    where: { id },
    data: { isActive: false, deletedAt: new Date() }
  });
}
