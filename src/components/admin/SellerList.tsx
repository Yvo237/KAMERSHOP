import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check, X as XIcon, Pause, Store, Mail, Phone, Calendar, Search, KeyRound,
} from "lucide-react";
import { useStore } from "../../data/store";
import { supabase } from "../../lib/supabase";
import type { SellerStatus } from "../../data/types";

const FILTERS: { v: SellerStatus | "all"; color: string }[] = [
  { v: "all", color: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200" },
  { v: "pending", color: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300" },
  { v: "active", color: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300" },
  { v: "rejected", color: "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300" },
];

export default function SellerList() {
  const { t } = useTranslation();
  const users = useStore((s) => s.users);
  const refreshUsers = useStore((s) => s.refreshUsers);
  const approveSeller = useStore((s) => s.approveSeller);
  const rejectSeller = useStore((s) => s.rejectSeller);
  const suspendSeller = useStore((s) => s.suspendSeller);

  const [filter, setFilter] = useState<SellerStatus | "all">("pending");
  const [search, setSearch] = useState("");

  useEffect(() => { refreshUsers(); }, [refreshUsers]);

  const sellers = useMemo(() => {
    let l = users.filter((u) => u.role === "seller");
    if (filter !== "all") l = l.filter((u) => u.sellerStatus === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      l = l.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.shopName || "").toLowerCase().includes(q)
      );
    }
    return l.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [users, filter, search]);

  const handleApprove = (id: string, name: string) => {
    if (confirm(t("admin.approveConfirm", { name }))) approveSeller(id);
  };
  const handleReject = (id: string, name: string) => {
    if (confirm(t("admin.rejectConfirm", { name }))) rejectSeller(id);
  };
  const handlePasswordReset = async (email: string, name: string) => {
    if (!confirm(t("adminPassword.resetSub") + " " + name + " (" + email + ") ?")) return;
    const { error } = await supabase.auth.adminSendPasswordReset(email);
    if (error) alert(t("adminPassword.resetError"));
    else alert(t("adminPassword.resetSuccess") + " → " + email);
  };

  const statusLabel = (s: SellerStatus) =>
    s === "pending" ? t("admin.sellerPending")
      : s === "active" ? t("admin.sellerActive")
      : t("admin.sellerRejected");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.sellersTitle")}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.sellersSub")}</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("auth.fullName") + " / " + t("auth.email") + " / " + t("auth.shopName")}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {FILTERS.map((f) => (
            <button
              key={f.v}
              onClick={() => setFilter(f.v)}
              className={
                "shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition " +
                (filter === f.v ? "bg-slate-900 dark:bg-emerald-600 text-white" : f.color + " hover:opacity-80")
              }
            >
              {f.v === "all" ? t("admin.filterAll") : statusLabel(f.v)}
            </button>
          ))}
        </div>

        {sellers.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Store className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
            <p className="font-semibold">{t("admin.noSellers")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sellers.map((u) => (
              <div
                key={u.id}
                className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 text-white font-black flex items-center justify-center text-lg shrink-0">
                  {u.fullName.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-bold text-slate-900 dark:text-white">{u.fullName}</p>
                    <StatusPill status={u.sellerStatus!} />
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                    <p className="flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5" /> {u.shopName || "-"}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> {u.email}
                    </p>
                    {u.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" /> {u.phone}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> {new Date(u.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {u.sellerStatus !== "active" && (
                    <button
                      onClick={() => handleApprove(u.id, u.fullName)}
                      className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> {t("admin.approve")}
                    </button>
                  )}
                  {u.sellerStatus !== "rejected" && (
                    <button
                      onClick={() => handleReject(u.id, u.fullName)}
                      className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <XIcon className="w-3.5 h-3.5" /> {t("admin.reject")}
                    </button>
                  )}
                  {u.sellerStatus === "active" && (
                    <button
                      onClick={() => suspendSeller(u.id)}
                      className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Pause className="w-3.5 h-3.5" /> {t("admin.suspend")}
                    </button>
                  )}
                  {/* Reset mot de passe — disponible pour tous les vendeurs */}
                  <button
                    onClick={() => handlePasswordReset(u.email, u.fullName)}
                    className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1"
                    title={t("adminPassword.resetTitle")}
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: SellerStatus }) {
  const { t } = useTranslation();
  const f = FILTERS.find((x) => x.v === status);
  return (
    <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full " + (f?.color || "bg-slate-100")}>
      {status === "pending" ? t("admin.sellerPending")
        : status === "active" ? t("admin.sellerActive")
        : t("admin.sellerRejected")}
    </span>
  );
}
