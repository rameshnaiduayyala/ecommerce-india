import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BadgeCheck, Box, ChevronRight, Clock3, Gift, Heart, Leaf, MapPin, Sparkles, Truck, Crown, Flame } from "lucide-react";
import { Api } from "@/services/api/api-client.js";
import { useCountryStore } from "../../../stores/country.store.js";
import { SEO } from "../../../components/common/SEO.jsx";
import { ProductCard } from "../components/ProductCard.jsx";

const categorySeeds = [
  { key: "putharekulu", title: "Putharekulu", subtitle: "The paper sweet", emoji: "🥠", tone: "bg-[#f8e5d6]" },
  { key: "ghee-sweets", title: "Ghee Sweets", subtitle: "Made for celebrations", emoji: "✨", tone: "bg-[#f7e9b7]" },
  { key: "namkeen", title: "Namkeen", subtitle: "Crisp, savoury, moreish", emoji: "🌶️", tone: "bg-[#f4d4ca]" },
  { key: "gift-boxes", title: "Gift Boxes", subtitle: "Send a little joy", emoji: "🎁", tone: "bg-[#dce9d8]" },
];

function normalize(raw) {
  return Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.items) ? raw.items : Array.isArray(raw) ? raw : [];
}

function ProductShelf({ eyebrow, title, description, products, isLoading, href, accent = "teal", icon: Icon = Sparkles }) {
  const isGold = accent === "gold";
  return (
    <section className={isGold ? "bg-[#fff5c9] py-14 sm:py-20" : "bg-[#e7f8fa] py-14 sm:py-20"}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className={isGold ? "text-xs font-black uppercase tracking-[.18em] text-[#a96e06]" : "text-xs font-black uppercase tracking-[.18em] text-[#087f98]"}><Icon className="mr-1.5 inline h-4 w-4" />{eyebrow}</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-.04em] text-[#075b73] sm:text-4xl">{title}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#3d6872]">{description}</p>
          </div>
          <Link to={href} className="hidden items-center gap-1 text-sm font-bold text-[#075b73] sm:flex">View collection <ChevronRight className="h-4 w-4" /></Link>
        </div>
        {isLoading ? <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="aspect-[.78] animate-pulse rounded-3xl bg-white/60" />)}</div> : products.length > 0 ? <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{products.slice(0, 4).map((product) => <ProductCard key={product.id || product.slug} product={product} className="border-[#bdecef]" />)}</div> : <div className="mt-8 rounded-3xl border border-dashed border-[#83d8e0] bg-white/70 p-10 text-center text-sm text-[#3d6872]">Fresh selections are being prepared for this collection.</div>}
      </div>
    </section>
  );
}

export function HomePage() {
  const { country } = useCountryStore();
  const { data: featuredData, isLoading } = useQuery({
    queryKey: ["featured-products", country.code],
    queryFn: () => Api.catalog.getFeaturedProducts().catch(() => null),
    staleTime: 2 * 60 * 1000,
  });
  const { data: putharekuluData, isLoading: loadingPutharekulu } = useQuery({
    queryKey: ["home-putharekulu", country.code],
    queryFn: () => Api.catalog.getProducts({ categoryId: "putharekulu", limit: 4 }).catch(() => null),
    staleTime: 2 * 60 * 1000,
  });
  const { data: sweetsData, isLoading: loadingSweets } = useQuery({
    queryKey: ["home-traditional-sweets", country.code],
    queryFn: () => Api.catalog.getProducts({ categoryId: "traditional-sweets", limit: 4 }).catch(() => null),
    staleTime: 2 * 60 * 1000,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["home-categories"],
    queryFn: async () => normalize(await Api.catalog.getCategoryTree().catch(() => null)),
    staleTime: 10 * 60 * 1000,
  });

  const products = normalize(featuredData).slice(0, 8);
  const putharekuluProducts = normalize(putharekuluData);
  const sweetsProducts = normalize(sweetsData);
  const categoryLinks = useMemo(() => {
    const all = Array.isArray(categories) ? categories : [];
    return categorySeeds.map((seed) => {
      const match = all.find((item) => item.name?.toLowerCase().includes(seed.key.replace("-", " ")) || item.slug?.toLowerCase().includes(seed.key));
      return { ...seed, slug: match?.slug || seed.key };
    });
  }, [categories]);

  return (
    <div className="min-h-screen bg-[#fbf7ef] text-[#2f211b]">
      <SEO title="Aha Konaseema | Putharekulu & Indian Sweets" description="Authentic Konaseema foods, handmade Indian sweets, Putharekulu, festive gift boxes and savoury treats, delivered fresh across India." keywords="Aha Konaseema, putharekulu, pootharekulu, Indian sweets, Andhra sweets, Konaseema foods" schema={{ "@context": "https://schema.org", "@type": "WebSite", name: "Aha Konaseema", url: typeof window !== "undefined" ? window.location.origin : "" }} />

      <section className="mitti-hero relative overflow-hidden"><div className="absolute inset-0 mitti-hero-pattern opacity-60" /><div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:py-20">
        <div className="max-w-xl"><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d9a65f]/40 bg-[#fffaf0]/75 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-[#7c4a26]"><Sparkles className="h-3.5 w-3.5" /> Made in Andhra Pradesh</div><h1 className="max-w-lg font-serif text-5xl font-semibold leading-[.98] tracking-[-.04em] text-[#4d2b1c] sm:text-7xl">Sweet memories,<br /><span className="text-[#a84d2f]">wrapped by hand.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-[#745548] sm:text-lg">From delicate layers of Putharekulu to festive mithai boxes, we bring India’s sweetest traditions to your doorstep.</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/products" className="mitti-button-primary">Shop fresh sweets <ArrowRight className="h-4 w-4" /></Link><Link to="/products?category=putharekulu" className="mitti-button-secondary">Explore Putharekulu</Link></div><div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-[#7b5c4c]"><span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-[#b45b35]" /> Pan-India delivery</span><span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-[#b45b35]" /> Freshly packed</span></div></div>
        <div className="relative mx-auto flex min-h-[330px] w-full max-w-[540px] items-center justify-center sm:min-h-[430px]"><div className="absolute h-64 w-64 rounded-full bg-[#e9b65f]/45 blur-2xl sm:h-96 sm:w-96" /><div className="relative w-full max-w-[470px] rotate-[-3deg] rounded-[2.5rem] border-[10px] border-[#f8ead2] bg-[#d9a36a] p-3 shadow-[0_28px_55px_rgba(91,47,20,.2)]"><div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-[1.7rem] bg-[#8e482a] p-8 sm:min-h-[360px]"><div className="absolute -left-8 -top-8 h-32 w-32 rounded-full border border-[#f5d899]/30" /><div className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full border border-[#f5d899]/30" /><div className="relative rotate-[5deg] rounded-2xl bg-[#fff4d7] px-7 py-8 text-center shadow-xl sm:px-12 sm:py-11"><div className="text-5xl sm:text-7xl">🥠</div><p className="mt-3 font-serif text-2xl font-semibold text-[#6e371f] sm:text-3xl">Putharekulu</p><p className="mt-1 text-[10px] font-bold uppercase tracking-[.25em] text-[#b56b38]">Paper sweet · Since generations</p></div></div></div><div className="absolute bottom-3 left-2 rounded-2xl bg-[#fffaf0] px-4 py-3 shadow-lg sm:bottom-8 sm:left-0"><p className="text-[10px] font-bold uppercase tracking-widest text-[#a84d2f]">Small batch</p><p className="mt-1 text-sm font-semibold text-[#4d2b1c]">Big on tradition</p></div><div className="absolute right-1 top-5 rounded-2xl bg-[#426b45] px-4 py-3 text-white shadow-lg sm:right-0 sm:top-10"><p className="text-[10px] font-bold uppercase tracking-widest text-[#f7d995]">Pure ghee</p><p className="mt-1 text-sm font-semibold">No shortcuts</p></div></div>
      </div></section>

      <section className="border-b border-[#eadfce] bg-[#fffdf8]"><div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-[#eadfce] px-5 py-5 sm:grid-cols-4 sm:px-8 lg:px-12">{[[Leaf, "Traditional recipes", "Rooted in Andhra"], [Clock3, "Packed fresh", "Made in small batches"], [Gift, "Gifting made easy", "For every celebration"], [MapPin, "Delivered across India", "From our kitchen to yours"]].map(([Icon, title, sub]) => <div key={title} className="flex items-center gap-3 px-3 py-2 first:pl-0 sm:justify-center"><Icon className="hidden h-5 w-5 shrink-0 text-[#b45b35] sm:block" /><div><p className="text-xs font-bold text-[#4d2b1c] sm:text-sm">{title}</p><p className="mt-0.5 text-[10px] text-[#8a7165] sm:text-xs">{sub}</p></div></div>)}</div></section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12 lg:py-20"><div className="flex items-end justify-between gap-4"><div><p className="mitti-eyebrow">Shop by craving</p><h2 className="mitti-heading">A little sweetness for every mood</h2></div><Link to="/products" className="hidden items-center gap-1 text-sm font-bold text-[#a84d2f] sm:flex">View all <ChevronRight className="h-4 w-4" /></Link></div><div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">{categoryLinks.map((cat) => <Link key={cat.key} to={`/products?category=${encodeURIComponent(cat.slug)}`} className={`group rounded-3xl ${cat.tone} p-4 transition-transform hover:-translate-y-1 sm:p-6`}><div className="flex items-start justify-between"><span className="text-4xl transition-transform group-hover:scale-110 sm:text-5xl">{cat.emoji}</span><ArrowRight className="h-4 w-4 text-[#805a47] opacity-60" /></div><h3 className="mt-7 font-serif text-xl font-semibold text-[#4d2b1c] sm:text-2xl">{cat.title}</h3><p className="mt-1 text-xs text-[#805a47]">{cat.subtitle}</p></Link>)}</div></section>

      <ProductShelf eyebrow="Konaseema signature" title="Putharekulu, layered with love" description="Delicate rice-paper layers, pure ghee and just the right sweetness—our signature Andhra paper sweet, made for gifting and sharing." products={putharekuluProducts} isLoading={loadingPutharekulu} href="/products?category=putharekulu" icon={Crown} />

      <ProductShelf eyebrow="Indian mithai" title="Traditional sweets for every celebration" description="From ghee-rich classics to soft milk sweets, discover familiar flavours made for festivals, family gatherings and everyday treats." products={sweetsProducts} isLoading={loadingSweets} href="/products?category=traditional-sweets" accent="gold" icon={Flame} />

      <section className="bg-[#f2e8d8] py-14 sm:py-20"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"><div className="flex items-end justify-between gap-4"><div><p className="mitti-eyebrow">Loved by India</p><h2 className="mitti-heading">Best sellers, boxed fresh</h2></div><Link to="/products?filter=bestseller" className="hidden items-center gap-1 text-sm font-bold text-[#a84d2f] sm:flex">Shop best sellers <ChevronRight className="h-4 w-4" /></Link></div>{isLoading ? <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{[1,2,3,4].map((i) => <div key={i} className="aspect-[.78] animate-pulse rounded-3xl bg-white/60" />)}</div> : products.length > 0 ? <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{products.slice(0, 4).map((product) => <ProductCard key={product.id || product.slug} product={product} className="border-[#eadfce]" />)}</div> : <div className="mt-8 rounded-3xl border border-dashed border-[#caa98b] bg-[#fffaf0] p-10 text-center text-sm text-[#795746]">Your freshest favourites will appear here soon.</div>}</div></section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:px-12 lg:py-20"><div><p className="mitti-eyebrow">The Aha Konaseema promise</p><h2 className="mitti-heading max-w-md">The taste of home, wherever you are.</h2><p className="mt-5 max-w-lg text-sm leading-7 text-[#745548] sm:text-base">We work with sweet makers who still do things the beautiful old way: careful ingredients, patient hands, and recipes that carry a place within them.</p><div className="mt-7 grid grid-cols-2 gap-3 text-sm font-semibold text-[#4d2b1c]"><div className="rounded-2xl bg-white p-4 shadow-sm"><Heart className="mb-3 h-5 w-5 text-[#b45b35]" />Made with care</div><div className="rounded-2xl bg-white p-4 shadow-sm"><Box className="mb-3 h-5 w-5 text-[#b45b35]" />Gift-ready boxes</div></div></div><div className="grid grid-cols-2 gap-3"><div className="mt-8 rounded-[2rem] bg-[#426b45] p-6 text-white sm:p-8"><p className="text-4xl font-serif">01</p><p className="mt-12 text-sm font-bold">Pick your sweet</p><p className="mt-1 text-xs leading-5 text-white/70">Classic Putharekulu, ghee sweets or a little bit of everything.</p></div><div className="rounded-[2rem] bg-[#c9794f] p-6 text-white sm:p-8"><p className="text-4xl font-serif">02</p><p className="mt-12 text-sm font-bold">We pack the joy</p><p className="mt-1 text-xs leading-5 text-white/70">Freshly sealed and ready to make someone’s day.</p></div></div></section>
    </div>
  );
}

export default HomePage;
