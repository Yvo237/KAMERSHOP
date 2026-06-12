import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Package, ShoppingBag, TrendingUp, DollarSign, Clock,
  AlertTriangle, Users,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import { ProductIcon } from "../../utils/productIcon";
// Dashboard utilise ProductIcon directement car les "topProducts" ne portent que le nom de l'icône (pas l'objet Product complet).

export default function Dashboard() {
  const { t } = useTranslation();
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const users = useStore((s) => s.users);
  const pendingSellers = users.filter(
    (u) => u.role === "seller" && u.sellerStatus === "pending"
  ).length;

  const stats = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((s, o) => s + o.total, 0);
    const pending = orders.filter((o) => o.status === "pending").length;
    const lowStock = products.filter((p) => p.stock <= 5).length;
    return {
      revenue, ordersCount: orders.length, pending, products: products.length, lowStock,
    };
  }, [orders, products]);

  const recentOrders = orders.slice(0, 5);

  const topProducts = useMemo(() => {
    const counts: Record<string, { name: string; qty: number; image: string }> = {};
    orders.forEach((o) =>
      o.items.forEach((i) => {
        if (!counts[i.product.id]) {
          counts[i.product.id] = { name: i.product.name, qty: 0, image: i.product.image };
        }
        counts[i.product.id].qty += i.quantity;
      })
    );
    return Object.values(counts).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [orders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.dashboardTitle")}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.dashboardSub")}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={t("admin.statRevenue")} value={formatPrice(stats.revenue)} Icon={DollarSign} color="emerald" />
        <StatCard label={t("admin.statOrders")} value={stats.ordersCount.toString()} Icon={ShoppingBag} color="blue" />
        <StatCard label={t("admin.statPending")} value={stats.pending.toString()} Icon={Clock} color="amber" />
        <StatCard label={t("admin.statProducts")} value={stats.products.toString()} Icon={Package} color="purple" />
      </div>

      {pendingSellers > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 rounded-xl p-4 text-sm flex items-center gap-3">
          <Users className="w-5 h-5" />
          <span>{t("admin.pendingSellers", { n: pendingSellers })}</span>
        </div>
      )}

      {stats.lowStock > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-xl p-4 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <span>{t("admin.lowStock", { n: stats.lowStock })}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" /> {t("admin.recentOrders")}
          </h2>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">{t("admin.noOrders")}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentOrders.map((o) => (
                <li key={o.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{o.customer.fullName}</p>
                    <p className="text-xs text-slate-500">{o.id} - {new Date(o.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm text-emerald-700 dark:text-emerald-400">{formatPrice(o.total)}</p>
                    <StatusBadge status={o.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> {t("admin.topProducts")}
          </h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">{t("admin.noSales")}</p>
          ) : (
            <ul className="space-y-3">
              {topProducts.map((p, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <ProductIcon name={p.image} className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  <span className="flex-1 text-sm font-medium text-slate-900 dark:text-white truncate">{p.name}</span>
                  <span className="text-xs font-bold text-slate-500">{t("order.sold", { n: p.qty })}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label, value, Icon, color,
}: { label: string; value: string; Icon: any; color: "emerald" | "blue" | "amber" | "purple" }) {
  const map: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    purple: "bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  };
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
      <div className={"w-9 h-9 rounded-lg flex items-center justify-center " + map[color]}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{label}</p>
      <p className="text-xl font-black text-slate-900 dark:text-white mt-1 truncate">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    shipped: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
    delivered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    cancelled: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  };
  return (
    <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full " + (map[status] || "bg-slate-100 text-slate-600")}>
      {t(`order.${status}`)}
    </span>
  );
}
