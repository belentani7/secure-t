import { useEffect, useState } from "react";
import { BadgeCheck, ShieldX } from "lucide-react";
import { Link, useRoute } from "wouter";

import { api, ApiError, type Verification } from "@/lib/api";
import { useTranslation } from "@/lib/i18n";

export default function Verify() {
  const { t } = useTranslation();
  const [, params] = useRoute("/verify/:code");
  const code = params?.code ?? "";
  const [state, setState] = useState<"loading" | "ok" | "missing" | "unavailable">("loading");
  const [data, setData] = useState<Verification | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    api
      .verify(code)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setState("ok");
      })
      .catch((error) => {
        if (cancelled) return;
        setState(error instanceof ApiError && error.status === 404 ? "missing" : "unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <div className="grid min-h-screen place-items-center bg-[#071016] px-5 py-12 text-[#f3f7f3]">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0b171d] p-7">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-white/40">
          {t("verify.eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold">{t("verify.title")}</h1>
        <p className="mt-2 font-mono text-sm text-[#b8f36b]">{code}</p>

        {state === "loading" && <p className="mt-8 text-sm text-white/60">{t("verify.loading")}</p>}

        {state === "missing" && (
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-[#ff8377]/30 bg-[#ff8377]/10 p-4 text-sm text-[#ff8377]">
            <ShieldX className="mt-0.5 size-5 shrink-0" />
            <p>{t("verify.not_found")}</p>
          </div>
        )}

        {state === "unavailable" && (
          <p role="alert" className="mt-8 rounded-xl border border-white/20 p-4 text-sm text-white/70">
            {t("verify.unavailable")}
          </p>
        )}

        {state === "ok" && data && (
          <div className="mt-8 space-y-4">
            <div
              className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${
                data.valid
                  ? "border-[#b8f36b]/30 bg-[#b8f36b]/10 text-[#b8f36b]"
                  : "border-[#ff8377]/30 bg-[#ff8377]/10 text-[#ff8377]"
              }`}
            >
              {data.valid ? <BadgeCheck className="size-5" /> : <ShieldX className="size-5" />}
              {data.valid ? t("verify.valid") : t("verify.revoked")}
            </div>

            <p className="text-sm leading-relaxed text-white/70">{t("verify.scope")}</p>
            <dl className="divide-y divide-white/10 rounded-xl border border-white/10">
              {[
                [t("verify.holder"), data.holder],
                [t("verify.program"), data.programTitle],
                [t("verify.issued"), new Date(data.issuedAt).toLocaleDateString()],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-white/50">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <Link href="/" className="mt-8 inline-block text-sm font-semibold text-[#b8f36b] hover:underline">
          {t("verify.back")}
        </Link>
      </div>
    </div>
  );
}
