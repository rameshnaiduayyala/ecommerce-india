import React, { useState, useRef, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Api } from "@/services/api/api-client.js";
import { SearchAutocompleteDropdown } from "./SearchAutocompleteDropdown.jsx";
import { useCountryStore } from "../../stores/country.store.js";
import { useCartStore } from "../../stores/cart.store.js";
import { useAuthStore } from "../../stores/auth.store.js";
import { ROUTES } from "../../constants/routes.js";
import { SUPPORTED_COUNTRIES } from "../../constants/countries.js";
import {
  Search,
  ShoppingCart,
  User,
  Heart,
  Menu,
  ChevronDown,
  ChevronRight,
  X,
  Package,
  LogOut,
  Sparkles,
  Building2,
  LayoutDashboard,
  Boxes,
  Grid,
  Layers,
  ArrowRight,
  Flame,
} from "lucide-react";

export function PublicHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { country, setCountry } = useCountryStore();
  const { cart, openCart } = useCartStore();
  const { user, isAuthenticated, activeCompany, logout } = useAuthStore();

  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const isSuperAdmin =
    user?.role === "SUPERADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    roles.includes("SUPERADMIN") ||
    roles.includes("SUPER_ADMIN");

  const isAdmin =
    isSuperAdmin ||
    user?.role === "ADMIN" ||
    roles.includes("ADMIN");

  const isB2B =
    user?.customerType === "B2B" ||
    Boolean(activeCompany) ||
    Boolean(user?.company) ||
    Boolean(user?.companyId) ||
    Boolean(user?.business) ||
    Boolean(user?.bulkBusiness) ||
    user?.role === "COMPANY_ADMIN" ||
    user?.role === "COMPANY_BUYER" ||
    roles.includes("COMPANY_ADMIN") ||
    roles.includes("COMPANY_BUYER") ||
    roles.includes("B2B");

  // ── Fetch dynamic Category Tree from API ──
  const { data: categoryTree = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ["public-category-tree"],
    queryFn: async () => {
      const res = await Api.catalog.getCategoryTree();
      const tree = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      if (tree.length > 0) return tree;
      const flat = await Api.catalog.getCategories();
      return Array.isArray(flat?.data) ? flat.data : Array.isArray(flat?.items) ? flat.items : Array.isArray(flat) ? flat : [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const categories = useMemo(() => {
    const raw = Array.isArray(categoryTree) ? categoryTree : [];
    const sortList = (items) => {
      if (!Array.isArray(items)) return [];
      return [...items]
        .sort((a, b) => {
          const orderA = a.sortOrder !== undefined && a.sortOrder !== null ? Number(a.sortOrder) : 0;
          const orderB = b.sortOrder !== undefined && b.sortOrder !== null ? Number(b.sortOrder) : 0;
          if (orderA !== orderB) return orderA - orderB;
          return (a.name || "").localeCompare(b.name || "");
        })
        .map((cat) => ({
          ...cat,
          children: cat.children ? sortList(cat.children) : []
        }));
    };
    return sortList(raw);
  }, [categoryTree]);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState({ products: [], categories: [], total: 0 });
  const [isSearching, setIsSearching] = useState(false);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("vanom_recent_searches") || "[]");
    } catch {
      return [];
    }
  });

  const [selectedCategory, setSelectedCategory] = useState({ label: "All Categories", slug: "" });
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [expandedMobileCategories, setExpandedMobileCategories] = useState({});

  const searchContainerRef = useRef(null);
  const searchRequestIdRef = useRef(0);
  const mobileSearchContainerRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const categoryDropdownRef = useRef(null);
  const countryDropdownRef = useRef(null);
  const userRef = useRef(null);

  // Debounce search query by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Cancel/ignore stale requests when query changes
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setSearchResults({ products: [], categories: [], total: 0 });
      setIsSearching(false);
      return;
    }

    const abortController = new AbortController();
    const reqId = ++searchRequestIdRef.current;
    setIsSearching(true);

    Api.search.searchCatalog(
      {
        q: debouncedQuery,
        categoryId: selectedCategory.slug || undefined,
        country: country?.code,
        limit: 8
      },
      { signal: abortController.signal }
    )
      .then((res) => {
        // Discard stale response if a newer request has been made
        if (reqId !== searchRequestIdRef.current) return;
        let data = { products: [], categories: [], total: 0 };
        if (res && Array.isArray(res.products)) {
          data = res;
        } else if (res?.data && Array.isArray(res.data.products)) {
          data = res.data;
        } else if (res?.data?.data && Array.isArray(res.data.data.products)) {
          data = res.data.data;
        }
        setSearchResults(data);
        setIsSearching(false);
        setShowAutocomplete(true);
      })
      .catch((err) => {
        if (!abortController.signal.aborted) {
          setIsSearching(false);
        }
      });

    return () => {
      abortController.abort();
    };
  }, [debouncedQuery, selectedCategory.slug, country?.code]);

  // Reset activeIndex whenever search results change
  useEffect(() => {
    setActiveIndex(-1);
  }, [searchResults]);

  // Sync search input from URL (?search= or ?q=) when navigating to products page
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlSearch = params.get("search") || params.get("q") || "";
    setSearchQuery(urlSearch);
  }, [location.search]);

  const saveRecentSearch = (term) => {
    const clean = term?.trim();
    if (!clean || clean.length < 2) return;
    try {
      const updated = [clean, ...recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      setRecentSearches(updated);
      localStorage.setItem("vanom_recent_searches", JSON.stringify(updated));
    } catch {}
  };

  const removeRecentSearch = (term, e) => {
    e?.stopPropagation();
    try {
      const updated = recentSearches.filter((s) => s !== term);
      setRecentSearches(updated);
      localStorage.setItem("vanom_recent_searches", JSON.stringify(updated));
    } catch {}
  };

  const clearRecentSearches = (e) => {
    e?.stopPropagation();
    try {
      setRecentSearches([]);
      localStorage.removeItem("vanom_recent_searches");
    } catch {}
  };

  const toggleMobileCategory = (catId) => {
    setExpandedMobileCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const handleSelectCategory = (cat) => {
    const label = cat.label.replace(/^—\s*/, "");
    setSelectedCategory({ label, slug: cat.slug });
    setShowCategoryDropdown(false);

    // Immediately navigate to the chosen category products page
    if (cat.slug) {
      navigate(`${ROUTES.PRODUCTS}?category=${encodeURIComponent(cat.slug)}`);
    } else {
      navigate(ROUTES.PRODUCTS);
    }
  };

  const handleSelectProduct = (product) => {
    saveRecentSearch(product.name);
    setShowAutocomplete(false);
    setMobileSearchOpen(false);
    navigate(`/products/${product.slug || product.id}`);
  };

  const handleSelectSuggestedCategory = (cat) => {
    saveRecentSearch(cat.name);
    setShowAutocomplete(false);
    setMobileSearchOpen(false);
    navigate(`${ROUTES.PRODUCTS}?category=${encodeURIComponent(cat.slug || cat.id)}`);
  };

  const handleSelectRecentSearch = (term) => {
    setSearchQuery(term);
    saveRecentSearch(term);
    setShowAutocomplete(false);
    setMobileSearchOpen(false);
    navigate(`${ROUTES.PRODUCTS}?search=${encodeURIComponent(term)}`);
  };

  const handleSearch = (e) => {
    e?.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      saveRecentSearch(query);
      const catParam = selectedCategory.slug ? `&category=${encodeURIComponent(selectedCategory.slug)}` : "";
      navigate(`${ROUTES.PRODUCTS}?search=${encodeURIComponent(query)}${catParam}`);
      setShowAutocomplete(false);
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
    } else if (selectedCategory.slug) {
      navigate(`${ROUTES.PRODUCTS}?category=${encodeURIComponent(selectedCategory.slug)}`);
      setShowAutocomplete(false);
      setMobileMenuOpen(false);
      setMobileSearchOpen(false);
    }
  };

  const handleSearchKeyDown = (e) => {
    const products = searchResults?.products || [];

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!showAutocomplete) {
        setShowAutocomplete(true);
      } else {
        setActiveIndex((prev) => (prev < products.length - 1 ? prev + 1 : prev));
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > -1 ? prev - 1 : -1));
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowAutocomplete(false);
    } else if (e.key === "Enter") {
      if (showAutocomplete && activeIndex >= 0 && products[activeIndex]) {
        e.preventDefault();
        handleSelectProduct(products[activeIndex]);
      }
    }
  };

  // Focus mobile input on open
  useEffect(() => {
    if (mobileSearchOpen) {
      setTimeout(() => mobileSearchInputRef.current?.focus(), 100);
    }
  }, [mobileSearchOpen]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target)) {
        setShowCategoryDropdown(false);
      }
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target)) {
        setShowCountryDropdown(false);
      }
      if (userRef.current && !userRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target) &&
        (!mobileSearchContainerRef.current || !mobileSearchContainerRef.current.contains(e.target))
      ) {
        setShowAutocomplete(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close on route change
  useEffect(() => {
    setShowCategoryDropdown(false);
    setShowCountryDropdown(false);
    setShowUserMenu(false);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setShowAutocomplete(false);
  }, [location.pathname]);

  // Sync selectedCategory label from URL if present
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const catQuery = params.get("category");
    if (catQuery && categories.length > 0) {
      const match = searchCategoryOptions.find((c) => c.slug === catQuery);
      if (match) {
        setSelectedCategory({ label: match.label.replace(/^—\s*/, ""), slug: match.slug });
      }
    } else if (!catQuery && location.pathname === ROUTES.PRODUCTS) {
      setSelectedCategory({ label: "All Categories", slug: "" });
    }
  }, [location.search, categories]);

  // Build flattened search category options from API tree
  const searchCategoryOptions = useMemo(() => [
    { label: "All Categories", slug: "", isParent: true },
    ...categories.flatMap((cat) => [
      { label: cat.name, slug: cat.slug || cat.id, isParent: true, count: cat.count || cat._count?.products || 0 },
      ...(Array.isArray(cat.children)
        ? cat.children.map((sub) => ({
          label: `— ${sub.name}`,
          slug: sub.slug || sub.id,
          isParent: false,
          count: sub.count || sub._count?.products || 0,
        }))
        : []),
    ]),
  ], [categories]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F7F2DF] border-b border-[#ebdcb0] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
        {/* ─── Main Bar (Logo, Search with Category Selector, Wishlist, Account, Cart) ─── */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 lg:h-[68px] flex items-center gap-2 lg:gap-4 relative">
          {/* Left: Mobile Menu Trigger & Logo */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-gray-700 hover:bg-black/5 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Logo on Medium/Desktop screens */}
            <Link to={ROUTES.HOME} className="hidden lg:flex items-center py-1">
              <img
                src="/logo.png"
                alt="Vanom"
                className="h-8 sm:h-9 lg:h-11 w-auto object-contain hover:scale-102 transition-transform duration-200"
              />
            </Link>
          </div>

          {/* Logo — absolutely centered on mobile & tablet (< lg) */}
          <Link
            to={ROUTES.HOME}
            className="lg:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center pointer-events-auto z-0"
          >
            <img src="/logo.png" alt="Vanom" className="h-8 sm:h-9 w-auto object-contain" />
          </Link>

          {/* Center Search with Integrated Dynamic Category Dropdown */}
          <form
            ref={searchContainerRef}
            onSubmit={handleSearch}
            className="hidden lg:flex flex-1 mx-4 xl:mx-6 max-w-2xl items-center border border-gray-300 rounded-lg overflow-visible bg-white focus-within:border-[#003D2B] focus-within:ring-1 focus-within:ring-[#003D2B] transition-all relative h-[42px]"
          >
            {/* Category Dropdown Pill */}
            <div className="relative h-full" ref={categoryDropdownRef}>
              <button
                type="button"
                onClick={() => setShowCategoryDropdown((v) => !v)}
                className="h-full px-3.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-gray-900 border-r border-gray-200 bg-gray-50/80 hover:bg-gray-100 transition-colors whitespace-nowrap cursor-pointer rounded-l-lg"
              >
                <span className="max-w-[120px] truncate">{selectedCategory.label}</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {showCategoryDropdown && (
                <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl border border-gray-200 shadow-xl py-1.5 z-50 animate-in fade-in-50 duration-100 max-h-72 overflow-y-auto">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                    Filter by Category
                  </div>
                  {searchCategoryOptions.map((cat, idx) => {
                    const isSelected = selectedCategory.slug === cat.slug;
                    return (
                      <button
                        key={`${cat.slug}-${idx}`}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        className={`w-full text-left px-3.5 py-1.5 text-xs transition-colors flex items-center justify-between cursor-pointer group ${isSelected
                            ? "bg-[#EAF7F0] text-[#003D2B] font-bold"
                            : cat.isParent
                              ? "text-gray-900 font-semibold hover:bg-gray-50"
                              : "text-gray-600 pl-6 hover:bg-gray-50"
                          }`}
                      >
                        <span className="truncate">{cat.label}</span>
                        {cat.count > 0 && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ml-2 ${
                              isSelected
                                ? "bg-[#003D2B] text-white"
                                : "bg-[#F0F5F2] text-[#006B3C] group-hover:bg-[#e2ede6]"
                            }`}
                          >
                            {cat.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Input Field */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAutocomplete(true);
              }}
              onFocus={() => setShowAutocomplete(true)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search for products, brands and more..."
              className="flex-1 px-3.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none bg-transparent"
            />

            {/* Clear Button */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setShowAutocomplete(false);
                }}
                className="p-1 mr-1 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              aria-label="Search"
              className="h-full px-5 bg-[#003D2B] hover:bg-[#002d20] text-white flex items-center justify-center transition-colors cursor-pointer rounded-r-[7px]"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Autocomplete Dropdown */}
            <SearchAutocompleteDropdown
              isOpen={showAutocomplete}
              isSearching={isSearching}
              searchQuery={searchQuery}
              searchResults={searchResults}
              recentSearches={recentSearches}
              activeIndex={activeIndex}
              onSelectProduct={handleSelectProduct}
              onSelectCategory={handleSelectSuggestedCategory}
              onSelectRecentSearch={handleSelectRecentSearch}
              onRemoveRecentSearch={removeRecentSearch}
              onClearRecentSearches={clearRecentSearches}
              onViewAll={handleSearch}
              currency={country?.currency}
              currencySymbol={country?.symbol}
            />
          </form>

          {/* Right Action Links */}
          <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:gap-3 shrink-0">
            {/* Mobile Search Icon Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              className="lg:hidden p-1.5 rounded-lg text-gray-700 hover:text-[#358B5B] hover:bg-black/5 transition-colors cursor-pointer"
              aria-label="Toggle search"
            >
              {mobileSearchOpen ? (
                <X className="w-[19px] h-[19px] text-gray-700" />
              ) : (
                <Search className="w-[19px] h-[19px] text-gray-700" />
              )}
            </button>

            {/* Country / Currency Selector (Visible in Mobile Landscape & Desktop) */}
            <div className="relative hidden sm:block shrink-0" ref={countryDropdownRef}>
              {/* India Store & Currency Indicator */}
              <div
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[#ebdcb0] bg-white/70 text-gray-800 text-xs font-semibold shadow-2xs select-none shrink-0"
                title="Store: India (INR · ₹)"
              >
                <img
                  src={country.flagUrl || `https://flagcdn.com/w40/${country.code.toLowerCase()}.png`}
                  alt={country.name}
                  className="w-4 h-4 rounded-full object-cover border border-gray-200 shrink-0"
                  onError={(e) => {
                    e.target.style.display = "none";
                    if (e.target.nextSibling) e.target.nextSibling.style.display = "inline";
                  }}
                />
                <span className="hidden" style={{ display: "none" }}>{country.flag}</span>
                <span className="font-bold text-[11px] text-gray-900">{country.code}</span>
                <span className="text-[10px] text-gray-500 font-normal hidden lg:inline">({country.symbol})</span>
              </div>
            </div>

            {/* Wishlist */}
            <Link
              to={ROUTES.WISHLIST || "/wishlist"}
              className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#003D2B] transition-colors group cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px] text-gray-600 group-hover:text-[#003D2B] transition-colors" />
              <span className="hidden lg:inline">Wishlist</span>
            </Link>

            {/* Account / Sign In */}
            {/* Account / Sign In */}
            <div className="relative" ref={userRef}>
              {isAuthenticated ? (
                <>
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="p-1.5 lg:px-2 lg:py-1 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#003D2B] transition-colors cursor-pointer"
                  >
                    <User className="w-[19px] h-[19px] text-gray-600" />
                    <span className="hidden lg:inline truncate max-w-[90px]">
                      {user?.firstName || "Account"}
                    </span>
                    {isSuperAdmin ? (
                      <span className="hidden lg:inline-block text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                        Super Admin
                      </span>
                    ) : isAdmin ? (
                      <span className="hidden lg:inline-block text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                        Admin
                      </span>
                    ) : isB2B ? (
                      <span className="hidden lg:inline-block text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        B2B
                      </span>
                    ) : null}
                    <ChevronDown className="w-3 h-3 text-gray-400 hidden lg:inline" />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-gray-100 shadow-2xl py-1.5 z-50 overflow-hidden animate-in fade-in-50 duration-100">
                      {/* User Info Header */}
                      <div className="px-4 py-3 border-b border-gray-100 bg-emerald-50/50">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {user?.firstName} {user?.lastName}
                          </p>
                          {/* Role Badge */}
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${isSuperAdmin || isAdmin
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : isB2B
                                  ? "bg-amber-50 text-amber-800 border-amber-200"
                                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
                              }`}
                          >
                            {isSuperAdmin
                              ? "Super Admin"
                              : isAdmin
                                ? "Admin"
                                : isB2B
                                  ? activeCompany?.businessName || user?.company?.businessName || "B2B Company"
                                  : "Consumer"}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 truncate mt-0.5">{user?.email}</p>
                      </div>

                      {/* Admin Portal */}
                      {isAdmin && (
                        <div className="py-1 border-b border-gray-100">
                          <div className="px-4 py-1 text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                            {isSuperAdmin ? "Super Admin Portal" : "Admin Portal"}
                          </div>
                          <Link
                            to={ROUTES.ADMIN.DASHBOARD}
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors"
                          >
                            <LayoutDashboard className="w-3.5 h-3.5 text-rose-600" />
                            <span>Admin Dashboard</span>
                          </Link>
                        </div>
                      )}

                      {/* B2B Workspace */}
                      {isB2B && (
                        <div className="py-1 border-b border-gray-100">
                          <div className="px-4 py-1 text-[9px] font-bold text-amber-700 uppercase tracking-widest">
                            Company Workspace
                          </div>
                          <Link
                            to={ROUTES.B2B.DASHBOARD}
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition-colors"
                          >
                            <Building2 className="w-3.5 h-3.5 text-[#00875A]" />
                            <span>Dashboard</span>
                          </Link>
                        </div>
                      )}

                      {/* Consumer Area */}
                      <div className="py-1">
                        <div className="px-4 py-1 text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                          Personal Account
                        </div>
                        <Link
                          to={ROUTES.ACCOUNT}
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors"
                        >
                          <User className="w-3.5 h-3.5 text-emerald-600" />
                          <span>My Account Hub</span>
                        </Link>
                        <Link
                          to={ROUTES.ORDERS}
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-emerald-50 hover:text-[#003D2B] transition-colors"
                        >
                          <Package className="w-3.5 h-3.5 text-gray-400" />
                          <span>My Store Orders</span>
                        </Link>
                        <Link
                          to={ROUTES.WISHLIST || "/wishlist"}
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-emerald-50 hover:text-[#003D2B] transition-colors"
                        >
                          <Heart className="w-3.5 h-3.5 text-gray-400" />
                          <span>My Wishlist</span>
                        </Link>
                      </div>

                      {/* Sign Out */}
                      <div className="border-t border-gray-100 pt-1">
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            logout();
                          }}
                          className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer font-medium transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5 text-red-500" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to={ROUTES.LOGIN}
                  className="p-1.5 lg:px-2 flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#003D2B] transition-colors group cursor-pointer"
                >
                  <User className="w-[19px] h-[19px] text-gray-600 group-hover:text-[#003D2B] transition-colors" />
                  <span className="hidden lg:inline">Sign In</span>
                </Link>
              )}
            </div>

            {/* Cart with Counter Badge */}
            <button
              onClick={openCart}
              className="p-1.5 lg:px-2 flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#003D2B] transition-colors relative cursor-pointer group"
            >
              <div className="relative">
                <ShoppingCart className="w-[19px] h-[19px] text-gray-600 group-hover:text-[#003D2B] transition-colors" />
                <span className="absolute -top-1.5 -right-2 bg-[#F9BC15] text-[#003D2B] text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {cart?.itemCount || 0}
                </span>
              </div>
              <span className="hidden lg:inline">Cart</span>
            </button>
          </div>
        </div>

        {/* Mobile Expandable Search Bar */}
        {mobileSearchOpen && (
          <div className="lg:hidden px-4 pb-3 pt-2 bg-[#FFF7DD] border-t border-[#ebdcb0]/60 animate-in slide-in-from-top-2 duration-150 relative">
            <form
              ref={mobileSearchContainerRef}
              onSubmit={handleSearch}
              className="flex items-center border border-[#ebdcb0] rounded-xl overflow-visible bg-white shadow-md focus-within:border-[#358B5B] focus-within:ring-1 focus-within:ring-[#358B5B] transition-all h-10 relative"
            >
              <div className="pl-3 pr-1.5 text-gray-400 flex items-center justify-center">
                <Search className="w-4 h-4 text-[#358B5B]" />
              </div>
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAutocomplete(true);
                }}
                onFocus={() => setShowAutocomplete(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search products, categories & brands..."
                className="flex-1 px-1 py-2 text-xs text-gray-800 bg-transparent focus:outline-none placeholder:text-gray-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setShowAutocomplete(false);
                  }}
                  className="p-1 mr-1 text-gray-400 hover:text-gray-600 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search"
                className="h-full px-4 bg-[#358B5B] hover:bg-[#204B38] text-white text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              {/* Mobile Autocomplete Dropdown */}
              <SearchAutocompleteDropdown
                isOpen={showAutocomplete}
                isSearching={isSearching}
                searchQuery={searchQuery}
                searchResults={searchResults}
                recentSearches={recentSearches}
                activeIndex={activeIndex}
                onSelectProduct={handleSelectProduct}
                onSelectCategory={handleSelectSuggestedCategory}
                onSelectRecentSearch={handleSelectRecentSearch}
                onRemoveRecentSearch={removeRecentSearch}
                onClearRecentSearches={clearRecentSearches}
                onViewAll={handleSearch}
                currency={country?.currency}
                currencySymbol={country?.symbol}
              />
            </form>
          </div>
        )}
      </header>

      {/* ─── Mobile Slide-in Drawer with Hierarchical Category Accordions ─── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="fixed inset-y-0 left-0 w-[85%] max-w-[340px] bg-white shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-[#F7F2DF]">
              <img src="/logo.png" alt="Vanom" className="h-8 w-auto object-contain" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Primary Shortcuts */}
              <div className="space-y-1">
                {isAuthenticated && isAdmin && (
                  <Link
                    to={ROUTES.ADMIN.DASHBOARD}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 shadow-2xs mb-2"
                  >
                    <LayoutDashboard className="w-4 h-4 text-rose-600" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}

                {isAuthenticated && isB2B && (
                  <Link
                    to={ROUTES.B2B.DASHBOARD}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#00875A] bg-[#E6F4EA] border border-[#00875A]/20 shadow-2xs mb-2"
                  >
                    <Building2 className="w-4 h-4 text-[#00875A]" />
                    <span>B2B Wholesale Dashboard</span>
                  </Link>
                )}

                <Link
                  to={ROUTES.HOME}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-800 hover:bg-gray-100"
                >
                  <Package className="w-4 h-4 text-[#003D2B]" /> All Products & Deals
                </Link>
                <Link
                  to={ROUTES.WISHLIST}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-gray-800 hover:bg-gray-100"
                >
                  <Heart className="w-4 h-4 text-rose-500" /> Wishlist
                </Link>
                <Link
                  to={ROUTES.REGISTER_BUSINESS}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-[#006B3C] bg-[#EAF7F0]"
                >
                  <Building2 className="w-4 h-4 text-[#006B3C]" />
                  For Business / Wholesale
                </Link>
              </div>

              {/* Ship To & Currency Indicator */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                    Ship To & Currency
                  </span>
                  <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5 mt-0.5">
                    <span>{country.flag || "🇮🇳"}</span>
                    <span>{country.name || "India"} ({country.symbol || "₹"} {country.currency || "INR"})</span>
                  </span>
                </div>
              </div>

              {/* Dynamic Categories Tree Accordion (Parents & Children) */}
              <div>
                <div className="flex items-center justify-between px-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Explore Categories
                  </span>
                  <Link
                    to={ROUTES.PRODUCTS}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[10px] font-bold text-[#006B3C]"
                  >
                    View All
                  </Link>
                </div>

                <div className="space-y-1">
                  {categories.map((cat) => {
                    const hasChildren = Array.isArray(cat.children) && cat.children.length > 0;
                    const isExpanded = !!expandedMobileCategories[cat.id];
                    const catLink = `/products?category=${encodeURIComponent(cat.slug || cat.id)}`;

                    return (
                      <div key={cat.id} className="border border-gray-100 rounded-xl overflow-hidden bg-gray-50/50">
                        <div className="flex items-center justify-between p-2.5 bg-white">
                          <Link
                            to={catLink}
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center gap-2 text-xs font-bold text-gray-800 flex-1 truncate"
                          >
                            {cat.imageUrl ? (
                              <img src={cat.imageUrl} alt="" className="w-5 h-5 rounded object-cover" />
                            ) : (
                              <div className="w-5 h-5 rounded bg-emerald-100 text-[#003D2B] flex items-center justify-center text-[10px] font-bold">
                                {cat.name.charAt(0)}
                              </div>
                            )}
                            <span className="truncate">{cat.name}</span>
                          </Link>

                          {hasChildren ? (
                            <button
                              type="button"
                              onClick={() => toggleMobileCategory(cat.id)}
                              className="p-1 rounded-md hover:bg-gray-100 text-gray-500 cursor-pointer ml-2"
                              aria-label="Toggle subcategories"
                            >
                              <ChevronDown
                                className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? "rotate-180 text-[#003D2B]" : ""
                                  }`}
                              />
                            </button>
                          ) : (
                            <span className="text-[10px] text-gray-400 font-normal">
                              {cat.count || 0}
                            </span>
                          )}
                        </div>

                        {/* Expandable Child Subcategories */}
                        {hasChildren && isExpanded && (
                          <div className="p-2 space-y-1 bg-gray-50 border-t border-gray-100 animate-in slide-in-from-top-1 duration-150">
                            {cat.children.map((sub) => (
                              <Link
                                key={sub.id}
                                to={`/products?category=${encodeURIComponent(sub.slug || sub.id)}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs text-gray-700 hover:bg-emerald-50 hover:text-[#003D2B] transition-colors"
                              >
                                <span>{sub.name}</span>
                                <span className="text-[10px] text-gray-400">
                                  {sub.count || sub._count?.products || 0}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Auth Footer */}
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold cursor-pointer hover:bg-red-100 transition-colors"
                >
                  Sign Out
                </button>
              ) : (
                <Link
                  to={ROUTES.LOGIN}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#003D2B] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#002d20] transition-colors"
                >
                  <User className="w-3.5 h-3.5" /> Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PublicHeader;


