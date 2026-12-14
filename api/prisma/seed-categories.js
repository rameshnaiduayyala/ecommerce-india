import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// India-first assortment for the Aha Konaseema storefront.
export const categoriesData = [
  {
    name: "Putharekulu",
    slug: "putharekulu",
    imageUrl: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    subcategories: [
      { name: "Classic Putharekulu", slug: "classic-putharekulu" },
      { name: "Dry Fruit Putharekulu", slug: "dry-fruit-putharekulu" },
      { name: "Jaggery Putharekulu", slug: "jaggery-putharekulu" },
    ],
  },
  {
    name: "Traditional Sweets",
    slug: "traditional-sweets",
    imageUrl: "https://images.unsplash.com/photo-1575377427642-087cf684f29d?auto=format&fit=crop&w=800&q=80",
    subcategories: [
      { name: "Ghee Sweets", slug: "ghee-sweets" },
      { name: "Milk Sweets", slug: "milk-sweets" },
      { name: "Laddu & Modak", slug: "laddu-modak" },
      { name: "Bengali Sweets", slug: "bengali-sweets" },
    ],
  },
  {
    name: "Namkeen & Savouries",
    slug: "namkeen-savouries",
    imageUrl: "https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=800&q=80",
    subcategories: [
      { name: "Mixtures", slug: "mixtures" },
      { name: "Murukku & Chakli", slug: "murukku-chakli" },
      { name: "Kaju & Spiced Snacks", slug: "kaju-spiced-snacks" },
    ],
  },
  {
    name: "Gift Boxes",
    slug: "gift-boxes",
    imageUrl: "https://images.unsplash.com/photo-1513883049090-d0b7439799bf?auto=format&fit=crop&w=800&q=80",
    subcategories: [
      { name: "Festive Gift Boxes", slug: "festive-gift-boxes" },
      { name: "Wedding & Return Gifts", slug: "wedding-return-gifts" },
      { name: "Corporate Gifting", slug: "corporate-gifting" },
    ],
  },
  {
    name: "Pantry Favourites",
    slug: "pantry-favourites",
    imageUrl: "https://images.unsplash.com/photo-1599599810694-b5ac7b9b3c00?auto=format&fit=crop&w=800&q=80",
    subcategories: [
      { name: "Jaggery & Honey", slug: "jaggery-honey" },
      { name: "Dry Fruits", slug: "dry-fruits" },
      { name: "Filter Coffee & Chai", slug: "filter-coffee-chai" },
    ],
  },
];

export async function seedCategories() {
  console.log("🌱 Seeding Aha Konaseema parent and subcategories...");

  for (const [parentIndex, group] of categoriesData.entries()) {
    const parent = await prisma.category.upsert({
      where: { slug: group.slug },
      update: { name: group.name, imageUrl: group.imageUrl, parentId: null, isActive: true, showOnHome: true, sortOrder: parentIndex + 1 },
      create: { name: group.name, slug: group.slug, imageUrl: group.imageUrl, parentId: null, isActive: true, showOnHome: true, sortOrder: parentIndex + 1 },
    });

    console.log(`📁 Parent: ${parent.name}`);
    for (const [subIndex, sub] of group.subcategories.entries()) {
      const child = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: { name: sub.name, parentId: parent.id, isActive: true, sortOrder: subIndex + 1 },
        create: { name: sub.name, slug: sub.slug, parentId: parent.id, isActive: true, sortOrder: subIndex + 1 },
      });
      console.log(`  └── 📂 Sub: ${child.name}`);
    }
  }

  console.log(`✅ Seeded ${categoriesData.length} Indian sweets parent categories.`);
}

async function run() {
  try {
    await seedCategories();
  } catch (err) {
    console.error("❌ Category seed error:", err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.includes("seed-categories")) run();
