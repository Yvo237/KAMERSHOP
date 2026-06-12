import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Phone, MessageCircle, ChevronDown, ChevronUp, MapPin, Package,
  PackageCheck, ShieldCheck, AlertCircle, Banknote,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { OrderStatus, SubOrder } from "../../data/types";
import ProductImage from "../ui/ProductImage";
import { StatusPill } from "../ui/StatusPill";
import OrderTimeline from "../ui/OrderTimeline";

const FILTERS: (OrderStatus | "all" | "active")[] = [
  "all", "active",
  "confirmed", "awaiting_pickup", "picked_up", "in_transit",
  "out_for_delivery", "delivered", "delivery_failed", "refused", "cancelled",
];

interface MySale {
  orderId: string;
  customer: { fullName: string; phone: string; email?: string; address: string; city: string; notes?: string };
  paymentMethod: string;
  createdAt: string;
  subOrder: SubOrder;
}

export default function SellerOrders() {
  const { t } = useTranslation();
  const user = useStore((s) => s.currentUser);
  const orders = useStore((s) => s.orders);
  const transition = useStore((s) => s.transitionSubOrder);

  const [filter, setFilter] = useState<OrderStatus | "all" | "active">("active");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [cancelDialog, setCancelDialog] = useState<{ orderId: string; subId: string } | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const mySales: MySale[] = useMemo(() => {
    if (!user) return [];
    const out: MySale[] = [];
    for (const o of orders) {
      for (const sub of o.subOrders) {
        if (sub.sellerId === user.id) {
          out.push({
            orderId: o.id,
            customer: o.customer,
            paymentMethod: o.paymentMethod,
            createdAt: o.createdAt,
            subOrder: sub,
          });
        }
      }
    }
    return out.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [orders, user]);

  const filtered = useMemo(() => {
    if (filter === "all") return mySales;
    if (filter === "active") {
      return mySales.filter((s) =>
        !["delivered", "cancelled", "refused"].includes(s.subOrder.status)
      );
    }
    return mySales.filter((s) => s.subOrder.status === filter);
  }, [mySales, filter]);

  const waLink = (phone: string, subId: string) => {
    const msg = encodeURIComponent(`Bonjour, concernant votre commande ${subId} sur KamerShop...`);
    return `https://wa.me/${phone.replace(/\D/g, "")}?text=${msg}`;
  };

  const handleAction = (orderId: string, subId: string, newStatus: OrderStatus) => {
    const res = transition(orderId, subId, newStatus, "seller", { byName: user?.fullName });
    if (!res.ok) alert(res.error);
  };

  const handleCancel = () => {
    if (!cancelDialog) return;
    const res = transition(cancelDialog.orderId, cancelDialog.subId, "cancelled", "seller", {
      byName: user?.fullName,
      note: cancelReason,
      refusalReason: cancelReason,
    });
    if (!res.ok) alert(res.error);
    setCancelDialog(null);
    setCancelReason("");
  };

  if (!user) return null;

  const filterLabel = (f: typeof filter) => {
    if (f === "all") return t("admin.filterAll");
    if (f === "active") return "Actives";
    return t(`status.${camelize(f)}`);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-black text-slate-900 dark:text-white">{t("order.mySales")}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t("order.mySalesSub")} - {mySales.length}
        </p>
      </div>

      {/* Bandeau confiance */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-2xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-6 h-6 mt-0.5 shrink-0" />
        <div className="text-sm">
          <p className="font-bold">{t("escrow.title")}</p>
          <p className="text-emerald-50 text-xs mt-1">{t("escrow.sellerExplain")}</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={
              "shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition border " +
              (filter === f
                ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400")
            }
          >
            {filterLabel(f)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl py-16 text-center">
          <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
          <p className="font-bold text-slate-700 dark:text-slate-200">{t("order.noSales")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((sale) => {
            const sub = sale.subOrder;
            const open = expanded === sub.id;
            return (
              <div key={sub.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="p-3 flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-900 dark:text-white">{sale.customer.fullName}</p>
                      <StatusPill status={sub.status} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {sub.id} · {new Date(sale.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-emerald-700 dark:text-emerald-400">{formatPrice(sub.sellerPayout)}</p>
                    <p className="text-[10px] text-slate-500">
                      {t("order.payout")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a
                      href={`tel:${sale.customer.phone}`}
                      title={t("order.contactClient")}
                      className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    <a
                      href={waLink(sale.customer.phone, sub.id)} target="_blank" rel="noreferrer"
                      className="p-2 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => setExpanded(open ? null : sub.id)}
                      className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-4">
                    {/* Bandeau escrow status */}
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 flex items-start gap-2 text-xs">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      <div className="text-emerald-800 dark:text-emerald-300">
                        {sub.status === "delivered" ? (
                          <>
                            <p className="font-bold">{t("escrow.released")} ✓</p>
                            <p>Versement de {formatPrice(sub.sellerPayout)} sur votre Mobile Money sous 48h.</p>
                          </>
                        ) : (
                          <>
                            <p className="font-bold">{t("escrow.inEscrow")}</p>
                            <p>{t("escrow.sellerExplain")}</p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-sm text-slate-700 dark:text-slate-200">
                      <p className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {t("order.delivery")}
                      </p>
                      <p>{sale.customer.address}</p>
                      <p className="text-slate-600 dark:text-slate-400">{sale.customer.city}</p>
                      {sale.customer.notes && (
                        <p className="italic text-slate-500 mt-1">"{sale.customer.notes}"</p>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-sm text-slate-900 dark:text-white mb-2">{t("order.items")}</p>
                      <ul className="bg-white dark:bg-slate-900 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                        {sub.items.map((i) => (
                          <li key={i.product.id} className="flex items-center gap-3 p-2 text-sm text-slate-700 dark:text-slate-200">
                            <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                              <ProductImage product={i.product} iconClassName="w-5 h-5 text-emerald-600" />
                            </div>
                            <span className="flex-1 truncate">{i.product.name}</span>
                            <span className="text-slate-500">x {i.quantity}</span>
                            <span className="font-bold w-24 text-right">
                              {formatPrice(i.product.price * i.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-lg p-3 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between"><span>{t("order.subSubtotal")}</span><span>{formatPrice(sub.subtotal)}</span></div>
                      <div className="flex justify-between"><span>{t("cart.shipping")}</span><span>{sub.shipping === 0 ? t("cart.free") : formatPrice(sub.shipping)}</span></div>
                      <div className="flex justify-between text-amber-700 dark:text-amber-400">
                        <span>{t("order.commission")}</span><span>-{formatPrice(sub.commission)}</span>
                      </div>
                      <div className="flex justify-between pt-1 mt-1 border-t border-slate-200 dark:border-slate-700 font-black text-base text-emerald-700 dark:text-emerald-400">
                        <span>{t("order.payout")}</span><span>{formatPrice(sub.sellerPayout)}</span>
                      </div>
                    </div>

                    {/* Actions logistiques contextuelles */}
                    <SellerActions
                      sub={sub}
                      onAction={(s) => handleAction(sale.orderId, sub.id, s)}
                      onCancel={() => setCancelDialog({ orderId: sale.orderId, subId: sub.id })}
                    />

                    {/* Timeline complet */}
                    <OrderTimeline timeline={sub.timeline} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Dialog annulation */}
      {cancelDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setCancelDialog(null)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-black text-lg text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              {t("delivery.actions.cancel")}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              Le client sera intégralement remboursé. Le stock sera restitué.
            </p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              placeholder={t("delivery.refuseReasonPlaceholder")}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setCancelDialog(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleCancel}
                disabled={!cancelReason.trim()}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-50"
              >
                {t("delivery.actions.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SellerActions({
  sub, onAction, onCancel,
}: {
  sub: SubOrder;
  onAction: (s: OrderStatus) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();

  // Cas par cas selon l'état actuel
  if (sub.status === "confirmed") {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-emerald-200 dark:border-emerald-800">
        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-1">
          <PackageCheck className="w-4 h-4" />
          Action requise : préparer le colis
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
          {t("delivery.actions.markReadyHint")}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onAction("awaiting_pickup")}
            className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
          >
            <PackageCheck className="w-3.5 h-3.5" /> {t("delivery.actions.markReady")}
          </button>
          <button
            onClick={onCancel}
            className="px-3 py-2 rounded-lg bg-red-50 dark:bg-red-900/30 hover:bg-red-100 text-red-700 dark:text-red-300 text-xs font-bold"
          >
            {t("delivery.actions.cancel")}
          </button>
        </div>
      </div>
    );
  }

  if (sub.status === "awaiting_pickup") {
    return (
      <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-3 text-xs text-indigo-800 dark:text-indigo-300">
        <p className="font-bold">En attente du ramassage par notre livreur</p>
        <p className="mt-1">Tenez votre colis prêt. Notre équipe vous contactera sous 24h.</p>
      </div>
    );
  }

  if (sub.status === "picked_up" || sub.status === "in_transit" || sub.status === "out_for_delivery") {
    return (
      <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3 text-xs text-purple-800 dark:text-purple-300">
        <p className="font-bold">Colis en route vers le client</p>
        <p className="mt-1">Nous vous notifierons dès la livraison confirmée.</p>
      </div>
    );
  }

  if (sub.status === "delivered_pending_confirmation") {
    return (
      <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3 text-xs text-orange-800 dark:text-orange-300">
        <p className="font-bold">Colis remis au client - attente confirmation</p>
        <p className="mt-1">Le client doit saisir son code de livraison pour libérer le paiement.</p>
      </div>
    );
  }

  if (sub.status === "delivered") {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
        <Banknote className="w-5 h-5" />
        <div>
          <p className="font-bold">Livraison confirmée ✓ Versement sous 48h</p>
          <p>Le client a validé la réception. Vos fonds sont libérés.</p>
        </div>
      </div>
    );
  }

  return null;
}

function camelize(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
