import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Clock, XCircle, Mail, Phone, Store, CheckCircle2, Package,
  Plus, Pencil, Trash2, ShoppingBag, DollarSign,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { Product } from "../../data/types";
import ProductForm from "../admin/ProductForm";
import ProductImage from "../ui/ProductImage";
import SellerOrders from "./SellerOrders";

type SellerTab = "products" | "orders";

interface Props {
  onBack: () => void;
}

export default function SellerPage({ onBack }: Props) {
  const { t } = useTranslation();
  const user = useStore((s) => s.currentUser);
  const settings = useStore((s) => s.settings);

  if (!user || user.role !== "seller") return null;

  if (user.sellerStatus === "pending") {
    return (
      <Wrapper>
        <StatusCard
          Icon={Clock}
          color="amber"
          title={t("seller.pendingTitle")}
          message={t("seller.pendingMsg", { name: user.fullName })}
        >
          <ContactBlock email={settings.adminEmail} />
          <button onClick={onBack} className="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-sm font-bold">
            {t("nav.backToShop")}
          </button>
        </StatusCard>
      </Wrapper>
    );
  }

  if (user.sellerStatus === "rejected") {
    return (
      <Wrapper>
        <StatusCard
          Icon={XCircle}
          color="red"
          title={t("seller.rejectedTitle")}
          message={t("seller.rejectedMsg")}
        >
          <ContactBlock email={settings.adminEmail} />
          <button onClick={onBack} className="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-sm font-bold">
            {t("nav.backToShop")}
          </button>
        </StatusCard>
      </Wrapper>
    );
  }

  return <SellerDashboard />;
}

function SellerDashboard() {
  const { t } = useTranslation();
  const user = useStore((s) => s.currentUser)!;
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const removeProduct = useStore((s) => s.removeProduct);

  const [tab, setTab] = useState<SellerTab>("products");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  // Produits du vendeur
  const myProducts = useMemo(
    () => products.filter((p) => p.sellerId === user.id),
    [products, user.id]
  );

  // Stats calculées via sub-orders (multi-vendeurs)
  const { ordersCount, revenue, totalSold, pending } = useMemo(() => {
    let ordersSet = new Set<string>();
    let rev = 0;
    let sold = 0;
    let pendingCount = 0;
    for (const o of orders) {
      for (const sub of o.subOrders) {
        if (sub.sellerId !== user.id) continue;
        if (sub.status === "cancelled") continue;
        ordersSet.add(o.id);
        rev += sub.sellerPayout;
        sold += sub.items.reduce((s, i) => s + i.quantity, 0);
        if (sub.status === "pending") pendingCount += 1;
      }
    }
    return { ordersCount: ordersSet.size, revenue: rev, totalSold: sold, pending: pendingCount };
  }, [orders, user.id]);

  const handleDelete = (p: Product) => {
    if (confirm(t("product.deleteConfirm", { name: p.name }))) removeProduct(p.id);
  };

  return (
    <Wrapper>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Header banner */}
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-500 text-white rounded-2xl p-6 sm:p-8 flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <Store className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-black truncate">{user.shopName}</h1>
            <p className="text-emerald-50 text-sm flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {t("admin.sellerActive")} - {user.fullName}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard Icon={Package} label={t("sellerDash.stats.products")} value={myProducts.length.toString()} />
          <StatCard Icon={ShoppingBag} label={t("sellerDash.stats.orders")} value={ordersCount.toString()} subtitle={pending > 0 ? `${pending} ${t("admin.sellerPending").toLowerCase()}` : undefined} />
          <StatCard Icon={DollarSign} label={t("sellerDash.stats.revenue")} value={formatPrice(revenue)} subtitle={t("order.payout")} />
          <StatCard Icon={CheckCircle2} label={t("sellerDash.stats.status")} value={t("admin.sellerActive")} />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
          <TabButton active={tab === "products"} onClick={() => setTab("products")} Icon={Package} label={t("sellerDash.myProducts")} badge={myProducts.length} />
          <TabButton active={tab === "orders"} onClick={() => setTab("orders")} Icon={ShoppingBag} label={t("order.mySales")} badge={ordersCount} highlight={pending > 0 ? pending : undefined} />
        </div>

        {tab === "orders" && <SellerOrders />}

        {tab === "products" && <>
        {/* Welcome */}
        {myProducts.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="font-black text-slate-900 dark:text-white mb-2">{t("sellerDash.welcome")}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t("sellerDash.welcomeMsg")}</p>
          </div>
        )}

        {/* Products section */}
        <div>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">{t("sellerDash.myProducts")}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t("sellerDash.myProductsSub")} - {totalSold} {totalSold > 1 ? t("order.articles") : t("order.article")}
              </p>
            </div>
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" /> {t("sellerDash.addProduct")}
            </button>
          </div>

          {myProducts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl py-16 text-center">
              <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-200">{t("sellerDash.noProducts")}</p>
              <p className="text-sm text-slate-500 mt-1">{t("sellerDash.noProductsHint")}</p>
              <button
                onClick={() => { setEditing(null); setShowForm(true); }}
                className="mt-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 text-sm"
              >
                <Plus className="w-4 h-4" /> {t("sellerDash.addProduct")}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                    <ProductImage product={p} iconClassName="w-16 h-16 text-emerald-600" />
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-[10px] font-bold uppercase text-emerald-600">{t(`category.${p.category}`)}</p>
                    <h3 className="font-bold text-slate-900 dark:text-white mt-1 line-clamp-2 flex-1">{p.name}</h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-black text-emerald-700 dark:text-emerald-400">
                        {formatPrice(p.price)}
                      </span>
                      <span className={
                        "text-xs font-bold px-2 py-0.5 rounded " +
                        (p.stock === 0
                          ? "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                          : p.stock <= 5
                          ? "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300")
                      }>
                        {t("product.stock")}: {p.stock}
                      </span>
                    </div>
                    <div className="flex gap-1 mt-3">
                      <button
                        onClick={() => { setEditing(p); setShowForm(true); }}
                        className="flex-1 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> {t("common.edit")}
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </>}
      </div>

      {showForm && (
        <ProductForm
          product={editing}
          sellerId={user.id}
          sellerName={user.shopName || user.fullName}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </Wrapper>
  );
}

function StatCard({
  Icon, label, value, subtitle,
}: { Icon: any; label: string; value: string; subtitle?: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
      <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{label}</p>
      <p className="text-lg font-black text-slate-900 dark:text-white mt-1 truncate">{value}</p>
      {subtitle && <p className="text-[10px] text-slate-400 mt-0.5 truncate">{subtitle}</p>}
    </div>
  );
}

function TabButton({
  active, onClick, Icon, label, badge, highlight,
}: { active: boolean; onClick: () => void; Icon: any; label: string; badge?: number; highlight?: number }) {
  return (
    <button
      onClick={onClick}
      className={
        "px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 -mb-px transition relative " +
        (active
          ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
          : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-200")
      }
    >
      <Icon className="w-4 h-4" />
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 rounded-full">
          {badge}
        </span>
      )}
      {highlight !== undefined && highlight > 0 && (
        <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
          {highlight}
        </span>
      )}
    </button>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-emerald-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      {children}
    </div>
  );
}

function StatusCard({
  Icon, color, title, message, children,
}: {
  Icon: any; color: "amber" | "red"; title: string; message: string; children?: React.ReactNode;
}) {
  const cmap: Record<string, string> = {
    amber: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-300",
    red: "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300",
  };
  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
        <div className={"w-16 h-16 mx-auto rounded-full flex items-center justify-center " + cmap[color]}>
          <Icon className="w-9 h-9" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-4">{title}</h1>
        <p className="text-slate-600 dark:text-slate-300 mt-2 text-sm">{message}</p>
        {children}
      </div>
    </div>
  );
}

function ContactBlock({ email }: { email: string }) {
  const { t } = useTranslation();
  return (
    <div className="mt-5 bg-slate-50 dark:bg-slate-800 rounded-xl p-4 text-left text-sm">
      <p className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider mb-2">
        {t("seller.contactSupport")}
      </p>
      <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
        <Mail className="w-4 h-4 text-emerald-600" /> {email}
      </p>
      <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300 mt-1">
        <Phone className="w-4 h-4 text-emerald-600" /> +237 690 00 00 00
      </p>
    </div>
  );
}
