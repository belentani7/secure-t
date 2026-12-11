import { useState } from "react";
import { ArrowLeft, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "wouter";

import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";

type Mode = "login" | "register";

export default function Login() {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(email, name, password);
      navigate("/record");
    } catch (cause) {
      if (cause instanceof ApiError) {
        setError(
          cause.status === 401
            ? t("auth.error_credentials")
            : cause.status === 409
              ? t("auth.error_exists")
              : cause.message,
        );
      } else {
        setError(t("auth.error_network"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-[#071016] px-5 py-12 text-[#f3f7f3]">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
          <ArrowLeft className="size-4" /> {t("auth.back")}
        </Link>

        <div className="rounded-2xl border border-white/10 bg-[#0b171d] p-7">
          <span className="grid size-11 place-items-center rounded-xl bg-[#b8f36b] text-[#071016]">
            <ShieldCheck className="size-6" />
          </span>
          <h1 className="mt-5 font-display text-3xl font-bold">
            {mode === "login" ? t("auth.login_title") : t("auth.register_title")}
          </h1>
          <p className="mt-2 text-sm text-white/60">{t("auth.subtitle")}</p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 p-1">
            {(["login", "register"] as Mode[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setMode(option);
                  setError("");
                }}
                aria-pressed={mode === option}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  mode === option ? "bg-[#b8f36b] text-[#071016]" : "text-white/60 hover:text-white"
                }`}
              >
                {option === "login" ? t("auth.login") : t("auth.register")}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "register" && (
              <label className="block">
                <span className="text-sm font-semibold text-white/70">{t("auth.name")}</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#b8f36b]"
                />
              </label>
            )}

            <label className="block">
              <span className="text-sm font-semibold text-white/70">{t("auth.email")}</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#b8f36b]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-semibold text-white/70">{t("auth.password")}</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === "register" ? 10 : 1}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#b8f36b]"
              />
              {mode === "register" && (
                <span className="mt-2 block text-xs text-white/40">{t("auth.password_hint")}</span>
              )}
            </label>

            {error && (
              <p role="alert" className="rounded-xl border border-[#ff8377]/30 bg-[#ff8377]/10 px-4 py-3 text-sm text-[#ff8377]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-bold text-[#071016] transition hover:bg-[#d0ff9a] disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
              {mode === "login" ? t("auth.submit_login") : t("auth.submit_register")}
            </button>
          </form>

          <p className="mt-5 text-xs leading-relaxed text-white/40">{t("auth.session_note")}</p>
        </div>
      </div>
    </div>
  );
}
