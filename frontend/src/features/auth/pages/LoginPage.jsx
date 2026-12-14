import React from "react";
import { SEO } from "@/components/common/SEO.jsx";
import { useLoginForm } from "../hooks/useLoginForm.js";
import { AuthHeader } from "../components/AuthHeader.jsx";
import { QuickLoginSwitcher } from "../components/QuickLoginSwitcher.jsx";
import { LoginFormCard } from "../components/LoginFormCard.jsx";
import { SecurityTrustBadges } from "../components/SecurityTrustBadges.jsx";

export function LoginPage() {
  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    rememberMe,
    setRememberMe,
    loading,
    errorMessage,
    handleSubmit,
    handleQuickLogin,
    handleFillCredentials,
  } = useLoginForm();

  return (
    <div className="relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-[#eefafa] px-4 py-4 sm:px-6 lg:py-6">
      <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#19B7C8]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[#F3B51B]/20 blur-3xl" />

      <SEO
        title="Sign In | Aha Konaseema"
        description="Sign in to your Aha Konaseema account to manage sweets, orders, and wholesale purchases."
        noindex={true}
      />
      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white bg-white/80 shadow-[0_28px_80px_rgba(7,91,115,.18)] backdrop-blur-xl lg:grid-cols-[.88fr_1.12fr]">
        <section className="relative hidden overflow-hidden bg-[#075B73] p-8 text-white lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[34px] border-[#19B7C8]/25" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full border-[28px] border-[#F3B51B]/20" />
          <div className="relative z-10"><img src="/aha-konaseema-logo.png" alt="Aha Konaseema" className="w-[230px] drop-shadow-xl" /><p className="mt-10 text-xs font-black uppercase tracking-[.22em] text-[#F3B51B]">Welcome back</p><h1 className="mt-3 max-w-sm font-serif text-5xl leading-[.98] tracking-[-.04em]">The taste of home is waiting.</h1><p className="mt-5 max-w-sm text-sm leading-7 text-[#BDECF0]">Sign in to discover Konaseema flavours, order Putharekulu, and send a little sweetness to someone special.</p></div>
          <div className="relative z-10 grid grid-cols-2 gap-3 text-xs"><div className="rounded-2xl border border-white/15 bg-white/10 p-4"><p className="text-xl font-black text-[#F3B51B]">01</p><p className="mt-2 font-bold">Freshly packed</p><p className="mt-1 text-[#BDECF0]/75">Made for Indian celebrations</p></div><div className="rounded-2xl border border-white/15 bg-white/10 p-4"><p className="text-xl font-black text-[#F3B51B]">IN</p><p className="mt-2 font-bold">Made in India</p><p className="mt-1 text-[#BDECF0]/75">Delivered across India</p></div></div>
        </section>

        <section className="flex flex-col justify-center p-4 sm:p-8 lg:p-10">
          <div className="mb-5 lg:hidden"><AuthHeader subtitle="Access your orders, festive gifting, and wholesale account" /></div>
          <div className="mb-6 hidden lg:block"><p className="text-xs font-black uppercase tracking-[.2em] text-[#087F98]">Aha Konaseema account</p><h2 className="mt-2 font-serif text-4xl font-semibold tracking-[-.04em] text-[#075B73]">Sign in and keep exploring.</h2><p className="mt-2 text-sm text-[#6B8A91]">Your favourites, orders and gifting plans are all in one place.</p></div>
          <LoginFormCard email={email} setEmail={setEmail} password={password} setPassword={setPassword} showPassword={showPassword} setShowPassword={setShowPassword} rememberMe={rememberMe} setRememberMe={setRememberMe} loading={loading} errorMessage={errorMessage} onSubmit={handleSubmit} />
          <SecurityTrustBadges firstLabel="Secure sign in" secondLabel="India-only checkout" />
        </section>
      </div>
    </div>
  );
}

export default LoginPage;
