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
    <div className="relative min-h-[92vh] flex items-center justify-center bg-[#e7f8fa] px-4 py-10 overflow-hidden">
      {/* ── Aha Konaseema logo backdrop ── */}
      <div
        className="pointer-events-none absolute inset-0 bg-[length:520px_auto] bg-[right_10%_center] bg-no-repeat opacity-20"
        style={{ backgroundImage: "url('/aha-konaseema-logo.png')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(25,183,200,.3),transparent_35%),linear-gradient(135deg,#075b73_0%,#06475a_55%,#043242_100%)] opacity-95" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_80%,rgba(243,181,27,.22),transparent_24%)]" />

      <SEO
        title="Sign In | Aha Konaseema"
        description="Sign in to your Aha Konaseema account to manage sweets, orders, and wholesale purchases."
        noindex={true}
      />
      <div className="relative z-10 max-w-md w-full space-y-5">
        {/* Header */}
        <AuthHeader
          subtitle="Access your orders, festive gifting, and wholesale account"
        />

        {/* Login Form Card */}
        <LoginFormCard
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          rememberMe={rememberMe}
          setRememberMe={setRememberMe}
          loading={loading}
          errorMessage={errorMessage}
          onSubmit={handleSubmit}
        />

        {/* Security & Compliance Badges */}
        <SecurityTrustBadges
          firstLabel="256-Bit SSL Encrypted"
          secondLabel="ISO 9001 Compliant"
        />
      </div>
    </div>
  );
}

export default LoginPage;
