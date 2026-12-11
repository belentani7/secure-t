import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Download,
  FileSearch,
  GraduationCap,
  Loader2,
  LockKeyhole,
  LogIn,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { CAMPUS_PROGRAMS } from "@/data/campus.generated";
import { api, ApiError, type AdminStats, type AdminUser, type Credential, type Notification, type Role } from "@/lib/api";
import { campusItems, courseProgress, globalProgress, type ProgressState } from "@/lib/progress";
import { useTranslation } from "@/lib/i18n";

type PortalSection = "record" | "credentials" | "research" | "faculty" | "admin" | "settings";

const PROTECTED: PortalSection[] = ["record", "credentials", "admin", "settings"];

export default function Portal({ section }: { section: PortalSection }) {
  const { t } = useTranslation();
  const { user, loading, logout } = useAuth();

  const [progress, setProgress] = useState<ProgressState>({});
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [busy, setBusy] = useState("");
  const [password, setPassword] = useState("");

  const programs = useMemo(
    () =>
      CAMPUS_PROGRAMS.map((program) => ({
        ...program,
        items: campusItems(program.weeks.length),
      })),
    [],
  );

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [progressResult, credentialsResult, notificationsResult] = await Promise.all([
        api.progress(),
        api.credentials(),
        api.notifications(),
      ]);
      setProgress(progressResult.items);
      setCredentials(credentialsResult.credentials);
      setNotifications(notificationsResult.notifications);

      if (user.role === "admin") {
        const [statsResult, usersResult] = await Promise.all([
          api.adminStats(),
          api.adminUsers(),
        ]);
        setStats(statsResult.stats);
        setUsers(usersResult.users);
      }
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        toast.error(t("portal.real.load_error"));
      }
    }
  }, [user, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const global = globalProgress(progress, programs);

  const issue = async (slug: string) => {
    setBusy(slug);
    try {
      const result = await api.issueCredential(slug);
      toast.success(t("portal.credentials.issued"), {
        description: result.credential.code,
      });
      await load();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t("portal.real.load_error"));
    } finally {
      setBusy("");
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t("portal.credentials.copied"));
    } catch {
      toast.error(code);
    }
  };

  const exportData = async () => {
    setBusy("export");
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "secure-t-account.json";
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(t("portal.settings.exported"));
    } catch {
      toast.error(t("portal.real.load_error"));
    } finally {
      setBusy("");
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm(t("portal.settings.delete_confirm"))) return;
    setBusy("delete");
    try {
      await api.deleteAccount(password);
      setPassword("");
      toast.success(t("portal.settings.deleted"));
      await logout();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t("portal.real.load_error"));
    } finally {
      setBusy("");
    }
  };

  const changeRole = async (id: string, role: Role) => {
    try {
      await api.setRole(id, role);
      setUsers((current) => current.map((item) => (item.id === id ? { ...item, role } : item)));
      toast.success(t("portal.admin.role_saved"));
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : t("portal.real.load_error"));
    }
  };

  const header = (
    <header className="flex flex-wrap items-start justify-between gap-5 border-b border-white/10 pb-7">
      <div>
        <p className="eyebrow !text-[#b8f36b]">{t("portal.eyebrow")}</p>
        <h1 className="mt-3 font-display text-4xl font-bold">{t(`portal.${section}`)}</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/50">{t(`portal.section.${section}`)}</p>
      </div>
      {user && (
        <div className="flex items-center gap-3 rounded-xl border border-white/10 px-4 py-3 text-sm">
          <span className="grid size-8 place-items-center rounded-lg bg-[#b8f36b]/15 text-[#b8f36b]">
            <ShieldCheck className="size-4" />
          </span>
          <div>
            <p className="font-semibold">{user.name}</p>
            <p className="text-xs text-white/40">
              {user.email} · {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="ml-2 text-xs font-semibold text-white/50 hover:text-white"
          >
            {t("auth.logout")}
          </button>
        </div>
      )}
    </header>
  );

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#0b1117] text-white/60">
        <Loader2 className="size-6 animate-spin" />
      </main>
    );
  }

  if (!user && PROTECTED.includes(section)) {
    return (
      <main className="min-h-screen bg-[#0b1117] px-5 py-8 text-[#ecf2f4] sm:px-10">
        <div className="mx-auto max-w-6xl">
          {header}
          <div className="mt-10 max-w-xl rounded-2xl border border-[#b8f36b]/30 bg-[#b8f36b]/5 p-7">
            <LogIn className="size-6 text-[#b8f36b]" />
            <h2 className="mt-5 font-display text-2xl font-bold">{t("portal.guest.title")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/60">{t("portal.guest.body")}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#b8f36b] px-4 py-3 text-sm font-bold text-[#0b1117]"
            >
              <LogIn className="size-4" /> {t("portal.guest.cta")}
            </Link>
          </div>
          <Link href="/" className="mt-10 inline-flex items-center gap-2 text-sm font-bold text-[#b8f36b]">
            <ChevronLeft className="size-4" /> {t("portal.back_to_campus")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0b1117] px-5 py-8 text-[#ecf2f4] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <p role="status" className="mb-5 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white/70">
          {user ? t("portal.real.synced") : t("portal.demo_mode")}
        </p>

        {header}

        {section === "record" && (
          <div className="mt-8 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#111922] p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <GraduationCap className="text-[#b8f36b]" />
                  <h2 className="font-display text-xl font-bold">{t("portal.real.programs")}</h2>
                </div>
                <p className="font-mono text-sm text-[#b8f36b]">
                  {global.done}/{global.total} · {global.percent}%
                </p>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#b8f36b]" style={{ width: `${global.percent}%` }} />
              </div>

              <div className="mt-7 space-y-4">
                {programs.map((program) => {
                  const result = courseProgress(progress, program.slug, program.items);
                  return (
                    <div key={program.slug} className="border-b border-white/10 pb-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <b className="text-sm">{program.title}</b>
                          <p className="mt-1 text-xs text-white/40">
                            {result.done}/{result.total} · {program.hours} h
                          </p>
                        </div>
                        <span className="font-mono text-sm text-[#b8f36b]">{result.percent}%</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#b8f36b]"
                          style={{ width: `${result.percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111922] p-6">
              <h2 className="font-display text-xl font-bold">{t("portal.real.activity")}</h2>
              {notifications.length === 0 ? (
                <p className="mt-4 text-sm text-white/40">{t("portal.real.empty")}</p>
              ) : (
                <ul className="mt-4 divide-y divide-white/10">
                  {notifications.slice(0, 6).map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                      <div>
                        <b className="text-sm">{item.title}</b>
                        <p className="mt-1 text-xs text-white/45">{item.body}</p>
                      </div>
                      <time className="shrink-0 text-xs text-white/30">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {section === "credentials" && (
          <div className="mt-8 space-y-6">
            {credentials.length === 0 && (
              <p className="rounded-2xl border border-white/10 bg-[#111922] p-6 text-sm text-white/50">
                {t("portal.credentials.none")}
              </p>
            )}

            {credentials.map((credential) => (
              <div
                key={credential.code}
                className="rounded-2xl border border-[#b8f36b]/30 bg-[#b8f36b]/5 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Award className="text-[#b8f36b]" />
                    <h2 className="mt-4 font-display text-2xl font-bold">{credential.programTitle}</h2>
                    <p className="mt-1 text-xs text-white/45">
                      {new Date(credential.issuedAt).toLocaleDateString()} · {credential.code}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void copy(credential.code)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 hover:border-white/30"
                    >
                      <Copy className="size-3.5" /> {t("portal.credentials.copy")}
                    </button>
                    <Link
                      href={`/verify/${credential.code}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#b8f36b] px-3 py-2 text-xs font-bold text-[#0b1117]"
                    >
                      <BadgeCheck className="size-3.5" /> {t("portal.credentials.verify")}
                    </Link>
                  </div>
                </div>
              </div>
            ))}

            <div className="rounded-2xl border border-white/10 bg-[#111922] p-6">
              <h2 className="font-display text-xl font-bold">{t("portal.credentials.available")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-white/70">{t("verify.scope")}</p>
              <div className="mt-5 space-y-3">
                {programs.map((program) => {
                  const result = courseProgress(progress, program.slug, program.items);
                  const existing = credentials.find((item) => item.programSlug === program.slug);
                  return (
                    <div
                      key={program.slug}
                      className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3"
                    >
                      <div>
                        <b className="text-sm">{program.title}</b>
                        <p className="mt-1 text-xs text-white/40">
                          {result.done}/{result.total} · {result.percent}%
                        </p>
                      </div>
                      {existing ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#b8f36b]">
                          <CheckCircle2 className="size-3.5" /> {t("portal.credentials.issued")}
                        </span>
                      ) : result.complete ? (
                        <button
                          type="button"
                          disabled={busy === program.slug}
                          onClick={() => void issue(program.slug)}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#b8f36b] px-3 py-2 text-xs font-bold text-[#0b1117] disabled:opacity-50"
                        >
                          {busy === program.slug ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Award className="size-3.5" />
                          )}
                          {t("portal.credentials.issue")}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-white/35">
                          <LockKeyhole className="size-3.5" /> {t("portal.credentials.complete_hint")}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {section === "admin" && (
          <div className="mt-8 space-y-6">
            {user?.role !== "admin" ? (
              <p className="rounded-2xl border border-[#ff8377]/30 bg-[#ff8377]/10 p-6 text-sm text-[#ff8377]">
                {t("portal.admin.denied")}
              </p>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {stats &&
                    (
                      [
                        [t("portal.admin.users"), stats.users],
                        [t("portal.admin.credentials"), stats.credentials],
                        [t("portal.admin.progress"), stats.progressItems],
                        [t("portal.admin.sessions"), stats.activeSessions],
                        [t("portal.admin.new7d"), stats.newUsers7d],
                        [t("portal.admin.students"), stats.students],
                        [t("portal.admin.faculty"), stats.faculty],
                        [t("portal.admin.admins"), stats.admins],
                      ] as [string, number][]
                    ).map(([label, value]) => (
                      <div key={label} className="rounded-2xl border border-white/10 bg-[#111922] p-5">
                        <p className="font-mono text-3xl text-[#b8f36b]">{value}</p>
                        <p className="mt-2 text-sm text-white/45">{label}</p>
                      </div>
                    ))}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111922]">
                  <table className="w-full min-w-[42rem] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
                      <tr>
                        <th className="px-4 py-3">{t("portal.admin.table_user")}</th>
                        <th className="px-4 py-3">{t("portal.admin.table_role")}</th>
                        <th className="px-4 py-3">{t("portal.admin.table_progress")}</th>
                        <th className="px-4 py-3">{t("portal.admin.table_credentials")}</th>
                        <th className="px-4 py-3">{t("portal.admin.table_created")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {users.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <b>{item.name}</b>
                            <p className="text-xs text-white/40">{item.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={item.role}
                              onChange={(event) => void changeRole(item.id, event.target.value as Role)}
                              disabled={item.id === user.id}
                              className="rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs disabled:opacity-40"
                            >
                              <option value="student">student</option>
                              <option value="faculty">faculty</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{item.progressItems}</td>
                          <td className="px-4 py-3 font-mono text-xs">{item.credentials}</td>
                          <td className="px-4 py-3 text-xs text-white/40">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {section === "settings" && (
          <div className="mt-8 max-w-2xl space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#111922] p-6">
              <h2 className="font-display text-xl font-bold">{t("portal.settings.export")}</h2>
              <p className="mt-2 text-sm text-white/45">{t("portal.settings.export_desc")}</p>
              <button
                type="button"
                onClick={() => void exportData()}
                disabled={busy === "export"}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/80 hover:border-white/30 disabled:opacity-50"
              >
                {busy === "export" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                {t("portal.settings.export")}
              </button>
            </div>

            <div className="rounded-2xl border border-[#ff8377]/30 bg-[#ff8377]/5 p-6">
              <h2 className="font-display text-xl font-bold text-[#ff8377]">{t("portal.settings.delete")}</h2>
              <p className="mt-2 text-sm text-white/45">{t("portal.settings.delete_desc")}</p>
              <label className="mt-4 block">
                <span className="text-sm font-semibold text-white/70">{t("portal.settings.password")}</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none focus:border-[#ff8377]"
                />
              </label>
              <button
                type="button"
                onClick={() => void deleteAccount()}
                disabled={!password || busy === "delete"}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#ff8377] px-4 py-2.5 text-sm font-bold text-[#0b1117] disabled:opacity-50"
              >
                {busy === "delete" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                {t("portal.settings.delete")}
              </button>
            </div>
          </div>
        )}

        {section === "research" && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#111922] p-6">
            <div className="flex gap-3">
              <FileSearch className="mt-3 size-5 text-[#6be7f3]" />
              <p className="text-sm text-white/50">{t("portal.research.empty")}</p>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {["portal.research.owasp", "portal.research.nist", "portal.research.curriculum"].map((key) => (
                <div key={key} className="rounded-xl border border-white/10 p-4">
                  <FileSearch className="size-4 text-[#6be7f3]" />
                  <b className="mt-4 block text-sm">{t(key)}</b>
                  <small className="mt-2 block text-white/35">{t("portal.research.illustrative")}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "faculty" && (
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {[
              { key: "portal.faculty.evidence_queue", icon: FileSearch },
              { key: "portal.faculty.active_learners", icon: Users },
              { key: "portal.faculty.rubrics_calibrated", icon: CheckCircle2 },
            ].map(({ key, icon: Icon }) => (
              <div key={key} className="rounded-2xl border border-white/10 bg-[#111922] p-6">
                <Icon className="text-[#b8f36b]" />
                <p className="mt-8 font-mono text-4xl">—</p>
                <p className="mt-2 text-sm text-white/45">{t(key)}</p>
              </div>
            ))}
          </div>
        )}

        <Link href="/" className="mt-10 inline-flex items-center gap-2 text-sm font-bold text-[#b8f36b]">
          <ChevronLeft className="size-4" /> {t("portal.back_to_campus")}
        </Link>
      </div>
    </main>
  );
}
