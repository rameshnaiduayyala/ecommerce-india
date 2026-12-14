import React, { useEffect, useRef } from "react";
import { ShoppingCart, X, Minus, Plus, Trash2, ArrowRight, ShoppingBag } from "lucide-react";
import { useCartStore } from "../../../stores/cart.store.js";
import { useCountryStore } from "../../../stores/country.store.js";
import { formatPrice } from "../../../utils/formatters.js";
import { ROUTES } from "../../../constants/routes.js";

// ─── Mini Cart Item Row ────────────────────────────────────────────────────────
function MiniCartItem({ item, country, onIncrease, onDecrease, onRemove }) {
  const unitPrice = Number(item.price || item.unitPrice || 0);
  const href = `/products/${item.slug || item.id}`;

  return (
    <div className="group flex gap-3 border-b border-[#e7f1f2] py-3.5 last:border-0 animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Thumbnail */}
      <a
        href={href}
        className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#dcecef] bg-[#eefafa] transition-colors hover:border-[#0b9db2]"
      >
        <img
          src={item.image || "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=200&q=80"}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </a>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <a
          href={href}
          className="block line-clamp-2 text-xs font-semibold leading-snug text-[#12313b] hover:text-[#075b73]"
        >
          {item.name}
        </a>
        <div className="mt-1 text-sm font-black text-[#c84b42]">
          {formatPrice(unitPrice * item.quantity, country.currency, country.symbol)}
        </div>
        {/* Qty stepper */}
        <div className="mt-1.5 flex w-fit items-center gap-0 overflow-hidden rounded-full border border-[#b8d9df] bg-white">
          <button
            type="button"
            onClick={() => onDecrease(item.id, item.quantity - 1)}
            className="cursor-pointer px-2 py-1 text-[#075b73] transition-colors hover:bg-[#e7f8fa]"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-7 select-none text-center text-xs font-black text-[#12313b]">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onIncrease(item.id, item.quantity + 1)}
            className="cursor-pointer px-2 py-1 text-[#075b73] transition-colors hover:bg-[#e7f8fa]"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={() => onRemove(item.id)}
        className="self-start mt-0.5 p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
        title="Remove"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── Floating Cart Bubble + Drawer ────────────────────────────────────────────
export function FloatingCartBubble() {
  const { cart, isOpen, openCart, closeCart, updateItemQuantity, removeItem } = useCartStore();
  const { country } = useCountryStore();
  const drawerRef = useRef(null);

  const itemCount  = cart?.itemCount || cart?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const items      = cart?.items || [];
  const subtotal   = Number(cart?.subtotal || items.reduce((s, i) => s + (i.price || 0) * i.quantity, 0));
  const hasItems   = itemCount > 0;

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target)) {
        closeCart();
      }
    };
    // slight delay so the open-click doesn't immediately close
    const id = setTimeout(() => document.addEventListener("mousedown", handleClick), 50);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [isOpen, closeCart]);

  // Lock body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeCart(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeCart]);

  // Don't render bubble if cart is empty
  if (!hasItems) return null;

  return (
    <>
      {/* ── Backdrop ─────────────────────────────────────────────── */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[90] transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* ── Side Drawer ──────────────────────────────────────────── */}
      <div
        ref={drawerRef}
        className={`fixed right-0 top-0 z-[100] flex h-full w-full max-w-[420px] transform flex-col bg-[#fffdf5] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Aha Konaseema mini cart"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#dcecef] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#075b73]">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#12313b]">Your Aha bag</h2>
              <p className="text-[11px] text-[#78959b]">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="cursor-pointer rounded-xl p-2 text-[#78959b] transition-all hover:bg-[#e7f8fa] hover:text-[#075b73]"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items List */}
        <div className="flex-1 overscroll-contain overflow-y-auto px-5 py-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center pb-10">
              <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
                <ShoppingCart className="w-10 h-10 text-gray-300" />
              </div>
              <p className="text-sm text-gray-500">Your cart is empty</p>
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <MiniCartItem
                  key={item.id}
                  item={item}
                  country={country}
                  onIncrease={(id, qty) => updateItemQuantity(id, qty)}
                  onDecrease={(id, qty) => {
                    if (qty <= 0) removeItem(id);
                    else updateItemQuantity(id, qty);
                  }}
                  onRemove={removeItem}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="shrink-0 space-y-3 border-t border-[#dcecef] bg-white px-5 py-4">
            {/* Subtotal */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 font-medium">Subtotal</span>
              <span className="text-lg font-black text-[#c84b42]">
                {formatPrice(subtotal, country.currency, country.symbol)}
              </span>
            </div>
            <p className="text-[11px] text-gray-400 -mt-1">
              Tax & shipping calculated at checkout
            </p>

            {/* View full cart */}
            <button
              type="button"
              onClick={() => { closeCart(); window.location.href = ROUTES.CART; }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-[#075b73] bg-white py-3 text-sm font-bold text-[#075b73] transition-all duration-200 hover:bg-[#075b73] hover:text-white"
            >
              View Full Cart
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Checkout */}
            <button
              type="button"
              onClick={() => { closeCart(); window.location.href = ROUTES.CHECKOUT; }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#075b73] py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#0b9db2] active:scale-[0.99]"
            >
              Checkout ({itemCount} items)
            </button>

            {/* Free shipping progress */}
            {subtotal < 500 && (
              <div className="pt-1">
                <div className="flex justify-between text-[11px] text-gray-500 mb-1">
                  <span>Add <span className="font-bold text-[#007185]">{formatPrice(500 - subtotal, country.currency, country.symbol)}</span> more for free shipping</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#075b73] to-[#19b7c8] transition-all duration-500"
                    style={{ width: `${Math.min((subtotal / 500) * 100, 100)}%` }}
                  />
                </div>
              </div>
            )}
            {subtotal >= 500 && (
              <p className="text-[11px] text-[#067d62] font-semibold text-center">
                🎉 You've unlocked free shipping!
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Floating Bubble (FAB) ────────────────────────────────── */}
      <button
        type="button"
        onClick={openCart}
        aria-label={`Open cart (${itemCount} items)`}
        className={`group fixed bottom-6 right-6 z-[89] flex cursor-pointer items-center gap-2.5 rounded-full bg-[#075b73] py-3.5 pl-4 pr-5 text-white shadow-[0_8px_32px_rgba(7,91,115,.35)] transition-all duration-200 hover:bg-[#0b9db2] hover:shadow-[0_12px_40px_rgba(7,91,115,.45)] active:scale-95 ${
          isOpen ? "opacity-0 pointer-events-none scale-90" : "opacity-100 scale-100"
        }`}
      >
        {/* Icon */}
        <div className="relative">
          <ShoppingCart className="w-5 h-5" />
          {/* Bounce badge */}
          <span className="absolute -right-2.5 -top-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#f3b51b] px-1 text-[10px] font-black leading-none text-[#075b73] shadow-sm animate-bounce">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        </div>
        {/* Label */}
        <span className="text-sm font-bold tracking-tight">
          {formatPrice(subtotal, country.currency, country.symbol)}
        </span>
      </button>
    </>
  );
}
