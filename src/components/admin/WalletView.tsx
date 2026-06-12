import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Wallet, TrendingUp, TrendingDown, ShieldCheck, ArrowDownLeft,
  ArrowUpRight, Percent, RotateCcw,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { WalletTxType } from "../../data/types";

const TX_ICON: Record<WalletTxType, any> = {
  escrow_in: ArrowDownLeft,
  escrow_release: ArrowUpRight,
  commission: Percent,
  refund: RotateCcw,
  payout: ArrowUpRight,
};
const TX_COLOR: Record<WalletTxType, string> = {
  escrow_in: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30",
  escrow_release: "text-blue-600 bg-blue-50 dark:bg-blue-900/30",
  commission: "text-amber-600 bg-amber-50 dark:bg-amber-900/30",
  refund: "text-red-600 bg-red-50 dark:bg-red-900/30",
  payout: "text-purple-600 bg-purple-50 dark:bg-purple-900/30",
};

export default function WalletView() {
  const { t } = useTranslation();
  const txs = useStore((s) => s.walletTransactions);
  const users = useStore((s) => s.users);
  const refreshUsers = useStore((s) => s.refreshUsers);
  const balance = useStore((s) => s.walletBalance);
  const orders = useStore((s) => s.orders);

  const [filter, setFilter] = useState<"all" | WalletTxType>("all");

  // Soldes calculés
  const kamerBalance = balance("kamershop");
  const totalEscrowIn = useMemo(
    () => txs.filter((x) => x.type === "escrow_in").reduce((s, x) => s + x.amount, 0),
    [txs]
  );
  const totalReleased = useMemo(
    () => txs.filter((x) => x.type === "escrow_release").reduce((s, x) => s + x.amount, 0),
    [txs]
  );
  const totalCommission = useMemo(
    () => txs.filter((x) => x.type === "commission").reduce((s, x) => s + x.amount, 0),
    [txs]
  );
  const totalRefunds = useMemo(
    () => txs.filter((x) => x.type === "refund").reduce((s, x) => s + x.amount, 0),
    [txs]
  );

  // Argent actuellement en séquestre (commandes pas encore livrées)
  const inEscrow = useMemo(
    () =>
      orders
        .filter((o) => o.paymentStatus === "in_escrow" || o.paymentStatus === "partially_released")
        .reduce((sum, o) => {
          // pour partially_released, on enlève ce qui a déjà été libéré
          if (o.paymentStatus === "in_escrow") return sum + o.total;
          const released = o.subOrders
            .filter((s) => s.status === "delivered")
            .reduce((s2, s) => s2 + s.subtotal, 0);
          return sum + (o.total - released);
        }, 0),
    [orders]
  );

  // Soldes par vendeur
  const sellerBalances = useMemo(() => {
    const sellers = users.filter((u) => u.role === "seller");
    return sellers
      .map((s) => ({
        id: s.id,
        name: s.shopName || s.fullName,
        email: s.email,
        balance: balance(`seller:${s.id}`),
      }))
      .filter((s) => s.balance > 0)
      .sort((a, b) => b.balance - a.balance);
  }, [users, balance]);

  const filtered = useMemo(() => {
    if (filter === "all") return txs;
    return txs.filter((x) => x.type === filter);
  }, [txs, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Wallet className="w-6 h-6 text-emerald-600" />
          {t("wallet.title")}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("wallet.subtitle")}</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <BigStat
          Icon={ShieldCheck}
          color="emerald"
          label={t("wallet.inEscrow")}
          value={formatPrice(inEscrow)}
          hint={t("wallet.inEscrowHint")}
        />
        <BigStat
          Icon={Percent}
          color="amber"
          label={t("wallet.totalCommission")}
          value={formatPrice(totalCommission)}
          hint={t("wallet.totalCommissionHint")}
        />
        <BigStat
          Icon={TrendingUp}
          color="blue"
          label={t("wallet.totalIn")}
          value={formatPrice(totalEscrowIn)}
        />
        <BigStat
          Icon={TrendingDown}
          color="red"
          label={t("wallet.totalRefunds")}
          value={formatPrice(totalRefunds)}
        />
      </div>

      {/* KamerShop balance card */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-500 text-white rounded-2xl p-5 sm:p-6">
        <p className="text-sm font-medium text-emerald-50">{t("wallet.kamerBalance")}</p>
        <p className="text-3xl sm:text-4xl font-black mt-1">{formatPrice(kamerBalance)}</p>
        <div className="mt-3 pt-3 border-t border-white/20 grid grid-cols-2 gap-3 text-xs text-emerald-50">
          <div>
            <p className="opacity-80">Reçu en séquestre</p>
            <p className="font-bold">{formatPrice(totalEscrowIn)}</p>
          </div>
          <div>
            <p className="opacity-80">Libéré aux vendeurs</p>
            <p className="font-bold">{formatPrice(totalReleased)}</p>
          </div>
        </div>
      </div>

      {/* Soldes vendeurs */}
      {sellerBalances.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h2 className="font-black text-slate-900 dark:text-white mb-3">
            {t("wallet.sellerBalances")} ({sellerBalances.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            {t("wallet.sellerBalancesHint")}
          </p>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {sellerBalances.map((s) => (
              <li key={s.id} className="py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-amber-500 text-white font-black flex items-center justify-center text-sm shrink-0">
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 truncate">{s.email}</p>
                </div>
                <p className="font-black text-emerald-700 dark:text-emerald-400">
                  {formatPrice(s.balance)}
                </p>
              </li>
            ))}
          </ul>
          <button
            onClick={() => refreshUsers()}
            className="mt-3 text-xs text-emerald-700 dark:text-emerald-400 hover:underline font-bold"
          >
            Rafraîchir
          </button>
        </div>
      )}

      {/* Transactions */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <h2 className="font-black text-slate-900 dark:text-white">{t("wallet.transactions")}</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | WalletTxType)}
            className="bg-slate-100 dark:bg-slate-800 dark:text-white border-0 rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">{t("admin.filterAll")}</option>
            <option value="escrow_in">{t("wallet.tx.escrowIn")}</option>
            <option value="escrow_release">{t("wallet.tx.escrowRelease")}</option>
            <option value="commission">{t("wallet.tx.commission")}</option>
            <option value="refund">{t("wallet.tx.refund")}</option>
            <option value="payout">{t("wallet.tx.payout")}</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-8">{t("wallet.noTx")}</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => {
              const Icon = TX_ICON[tx.type];
              const cls = TX_COLOR[tx.type];
              return (
                <li key={tx.id} className="py-3 flex items-center gap-3">
                  <div className={"w-9 h-9 rounded-lg flex items-center justify-center shrink-0 " + cls}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {t(`wallet.tx.${camelize(tx.type)}`)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{tx.note}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {tx.account} · {new Date(tx.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <p className={
                    "font-black text-sm shrink-0 " +
                    (tx.type === "payout" ? "text-red-600" : "text-emerald-700 dark:text-emerald-400")
                  }>
                    {tx.type === "payout" ? "-" : "+"}{formatPrice(tx.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function BigStat({
  Icon, color, label, value, hint,
}: { Icon: any; color: "emerald" | "amber" | "blue" | "red"; label: string; value: string; hint?: string }) {
  const map: Record<string, string> = {
    emerald: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
    blue: "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
    red: "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400",
  };
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
      <div className={"w-9 h-9 rounded-lg flex items-center justify-center " + map[color]}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{label}</p>
      <p className="text-xl font-black text-slate-900 dark:text-white mt-1 truncate">{value}</p>
      {hint && <p className="text-[10px] text-slate-400 mt-0.5 truncate">{hint}</p>}
    </div>
  );
}

function camelize(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
