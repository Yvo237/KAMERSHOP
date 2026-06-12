import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Search, Phone, MessageCircle, ChevronDown, ChevronUp, MapPin, Store,
  ShieldCheck, Truck, Package, AlertCircle, Building2, CheckCircle2, X as XIcon,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { Order, OrderStatus, SubOrder, DeliveryHandoff } from "../../data/types";
import { allowedTransitions, STATUS_LABEL_KEY } from "../../data/orderUtils";
import { getCityMode } from "../../data/cities";
import ProductImage from "../ui/ProductImage";
import { StatusPill, PaymentStatusPill } from "../ui/StatusPill";
import OrderTimeline from "../ui/OrderTimeline";

const FILTERS: (OrderStatus | "all" | "active" | "disputed")[] = [
  "all", "active", "disputed",
  "pending", "confirmed", "awaiting_pickup", "picked_up", "in_transit",
  "out_for_delivery", "delivered_pending_confirmation", "delivered",
  "delivery_failed", "refused", "cancelled",
];

export default function OrderList() {
  const { t } = useTranslation();
  const orders = useStore((s) => s.orders);
  const transition = useStore((s) => s.transitionSubOrder);
  const recordHandoff = useStore((s) => s.recordHandoff);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "all" | "active" | "disputed">("active");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [handoffDialog, setHandoffDialog] = useState<{
    order: Order; sub: SubOrder;
  } | null>(null);

  const filtered = useMemo(() => {
    let l = orders;
    if (filter === "active") {
      l = l.filter((o) => !["delivered", "cancelled", "refused"].includes(o.status));
    } else if (filter === "disputed") {
      l = l.filter((o) => o.status === "disputed");
    } else if (filter !== "all") {
      l = l.filter((o) => o.status === filter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      l = l.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customer.fullName.toLowerCase().includes(q) ||
          o.customer.phone.includes(q)
      );
    }
    return l;
  }, [orders, filter, search]);

  const filterLabel = (f: typeof filter) => {
    if (f === "all") return t("admin.filterAll");
    if (f === "active") return "Actives";
    if (f === "disputed") return t("status.disputed");
    return t(STATUS_LABEL_KEY[f as OrderStatus]);
  };

  const waLink = (o: Order) => {
    const msg = encodeURIComponent(`Bonjour ${o.customer.fullName}, concernant votre commande ${o.id}...`);
    return `https://wa.me/${o.customer.phone.replace(/\D/g, "")}?text=${msg}`;
  };

  const handleAction = (orderId: string, subId: string, newStatus: OrderStatus) => {
    const res = transition(orderId, subId, newStatus, "admin", { byName: "Admin" });
    if (!res.ok) alert(res.error);
  };

  const disputedCount = orders.filter((o) => o.status === "disputed").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.ordersTitle")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.ordersCount", { n: orders.length })}</p>
        </div>
        {disputedCount > 0 && (
          <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-lg px-3 py-2 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span><strong>{disputedCount}</strong> litige(s) à arbitrer</span>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin.searchOrders")}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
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
          <div className="text-center py-12 text-slate-500">
            <p className="font-semibold">{t("order.empty")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((o) => (
              <div key={o.id} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="p-3 flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-900 dark:text-white">{o.customer.fullName}</p>
                      <StatusPill status={o.status} />
                      <PaymentStatusPill status={o.paymentStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {o.id} · {new Date(o.createdAt).toLocaleString()} ·
                      {" "}<Store className="w-3 h-3 inline" /> {o.subOrders.length} vendeur(s)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-emerald-700 dark:text-emerald-400">{formatPrice(o.total)}</p>
                    <p className="text-xs text-slate-500">{o.paymentMethod}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a
                      href={`tel:${o.customer.phone}`}
                      className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    <a
                      href={waLink(o)} target="_blank" rel="noreferrer"
                      className="p-2 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                      className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      {expanded === o.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {expanded === o.id && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-4">
                    {/* Bandeau escrow */}
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="flex-1 text-sm">
                        <p className="font-bold text-emerald-800 dark:text-emerald-300">
                          {t("escrow.title")}
                        </p>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                          État : <strong>{t(`escrow.${camelize(o.paymentStatus)}`)}</strong> · Total : {formatPrice(o.total)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="text-slate-700 dark:text-slate-200">
                        <p className="font-bold text-slate-900 dark:text-white mb-1">{t("order.customer")}</p>
                        <p>{o.customer.fullName}</p>
                        <p className="text-slate-600 dark:text-slate-400">{o.customer.phone}</p>
                        {o.customer.email && <p className="text-slate-600 dark:text-slate-400">{o.customer.email}</p>}
                      </div>
                      <div className="text-slate-700 dark:text-slate-200">
                        <p className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {t("order.delivery")}
                        </p>
                        <p>{o.customer.address}</p>
                        <p className="text-slate-600 dark:text-slate-400">{o.customer.city}</p>
                        {o.customer.notes && <p className="italic text-slate-500 mt-1">"{o.customer.notes}"</p>}
                      </div>
                    </div>

                    {/* Sub-orders */}
                    <div>
                      <p className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                        <Store className="w-4 h-4 text-emerald-600" />
                        {t("order.subOrders")} ({o.subOrders.length})
                      </p>
                      <div className="space-y-3">
                        {o.subOrders.map((sub) => (
                          <div key={sub.id} className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                            <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                              <div>
                                <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                  {sub.sellerName}
                                  <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                                    code: {sub.deliveryCode}
                                  </span>
                                </p>
                                <p className="text-[10px] text-slate-500">{sub.id}</p>
                              </div>
                              <StatusPill status={sub.status} />
                            </div>

                            <ul className="divide-y divide-slate-100 dark:divide-slate-800 mb-2">
                              {sub.items.map((i) => (
                                <li key={i.product.id} className="flex items-center gap-2 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                                  <div className="w-7 h-7 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                                    <ProductImage product={i.product} iconClassName="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <span className="flex-1 truncate">{i.product.name}</span>
                                  <span className="text-slate-500">x {i.quantity}</span>
                                  <span className="font-bold w-20 text-right">
                                    {formatPrice(i.product.price * i.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                              <div>
                                <p>{t("order.subSubtotal")}: <strong>{formatPrice(sub.subtotal)}</strong></p>
                                <p>{t("cart.shipping")}: <strong>{sub.shipping === 0 ? t("cart.free") : formatPrice(sub.shipping)}</strong></p>
                              </div>
                              {sub.commission > 0 && (
                                <div>
                                  <p>{t("order.commission")}: <span className="text-amber-700 dark:text-amber-400">-{formatPrice(sub.commission)}</span></p>
                                  <p className="font-bold text-emerald-700 dark:text-emerald-400">
                                    {t("order.payout")}: {formatPrice(sub.sellerPayout)}
                                  </p>
                                </div>
                              )}
                            </div>

                            {sub.refusalReason && (
                              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-2 text-xs text-red-700 dark:text-red-300 mb-2">
                                <strong>Raison :</strong> {sub.refusalReason}
                              </div>
                            )}

                            {/* Actions admin (super-pouvoirs) */}
                            <AdminActions
                              sub={sub}
                              onAction={(s) => handleAction(o.id, sub.id, s)}
                              onRecordHandoff={() => setHandoffDialog({ order: o, sub })}
                            />

                            <details className="mt-2">
                              <summary className="text-xs text-slate-500 cursor-pointer hover:text-emerald-700">
                                Voir le suivi détaillé
                              </summary>
                              <div className="mt-2">
                                <OrderTimeline timeline={sub.timeline} />
                              </div>
                            </details>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-right text-sm space-y-0.5 text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200 dark:border-slate-700">
                      <p>{t("cart.subtotal")}: <strong>{formatPrice(o.subtotal)}</strong></p>
                      <p>{t("cart.shipping")}: <strong>{o.shipping === 0 ? t("cart.free") : formatPrice(o.shipping)}</strong></p>
                      <p className="text-base font-black text-emerald-700 dark:text-emerald-400">{t("cart.total")}: {formatPrice(o.total)}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dialog "Enregistrer la remise" */}
      {handoffDialog && (
        <HandoffDialog
          order={handoffDialog.order}
          sub={handoffDialog.sub}
          onClose={() => setHandoffDialog(null)}
          onSubmit={(data) => {
            const res = recordHandoff(handoffDialog.order.id, handoffDialog.sub.id, data);
            if (!res.ok) {
              alert(res.error);
              return;
            }
            setHandoffDialog(null);
          }}
        />
      )}
    </div>
  );
}

function AdminActions({
  sub, onAction, onRecordHandoff,
}: {
  sub: SubOrder;
  onAction: (s: OrderStatus) => void;
  onRecordHandoff: () => void;
}) {
  const { t } = useTranslation();
  const nextOptions = allowedTransitions(sub.status, "admin").filter(
    (s) => s !== sub.status
  );

  // L'action principale (enregistrer la remise) est mise en avant si le colis est
  // sorti en livraison ou en transit.
  const canRecordHandoff = sub.status === "out_for_delivery" || sub.status === "in_transit";

  // On exclut "delivered_pending_confirmation" des quick actions car c'est le bouton
  // dédié "Enregistrer la remise" qui le déclenche (avec les bonnes infos).
  const naturalNext: Partial<Record<OrderStatus, { Icon: any; label: string; color: string }>> = {
    awaiting_pickup: { Icon: Package, label: "Marquer prêt", color: "bg-indigo-600 hover:bg-indigo-700" },
    picked_up: { Icon: Truck, label: "Ramassé", color: "bg-purple-600 hover:bg-purple-700" },
    in_transit: { Icon: Truck, label: "En transit", color: "bg-purple-600 hover:bg-purple-700" },
    out_for_delivery: { Icon: MapPin, label: "En tournée", color: "bg-cyan-600 hover:bg-cyan-700" },
    delivered: { Icon: ShieldCheck, label: "Forcer livré", color: "bg-emerald-600 hover:bg-emerald-700" },
  };

  if (nextOptions.length === 0 && !canRecordHandoff) return null;

  return (
    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
      {canRecordHandoff && (
        <button
          onClick={onRecordHandoff}
          className="px-3 py-1.5 rounded text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 flex items-center gap-1"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {t("admin.recordHandoff")}
        </button>
      )}
      {nextOptions
        .filter((s) => s !== "delivered_pending_confirmation")
        .map((s) => {
          const cfg = naturalNext[s];
          return (
            <button
              key={s}
              onClick={() => onAction(s)}
              className={
                "px-2 py-1 rounded text-[10px] font-bold text-white " +
                (cfg?.color || "bg-slate-700 hover:bg-slate-800")
              }
            >
              {cfg ? <cfg.Icon className="w-3 h-3 inline mr-1" /> : null}
              {cfg?.label || t(STATUS_LABEL_KEY[s])}
            </button>
          );
        })}
    </div>
  );
}

/**
 * Dialogue d'enregistrement de la remise.
 * - Si livraison à domicile (Douala/Yaoundé) : nom du livreur + note
 * - Si expédition autre ville : nom du transporteur + n° de bordereau + adresse agence
 *
 * Au submit, la commande passe en "delivered_pending_confirmation" avec démarrage
 * du compteur d'auto-confirmation (3j pour le domicile, 7j pour l'agence).
 */
function HandoffDialog({
  order, sub, onClose, onSubmit,
}: {
  order: Order;
  sub: SubOrder;
  onClose: () => void;
  onSubmit: (data: Omit<DeliveryHandoff, "autoConfirmAt">) => void;
}) {
  const { t } = useTranslation();
  const cityMode = getCityMode(order.customer.city);
  // Présélection du mode selon la ville client (modifiable)
  const [mode, setMode] = useState<"home_delivery" | "carrier_pickup">(
    cityMode === "delivery" ? "home_delivery" : "carrier_pickup",
  );
  const [handoffBy, setHandoffBy] = useState("");
  const [carrierName, setCarrierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [note, setNote] = useState("");

  const valid = mode === "home_delivery"
    ? handoffBy.trim().length > 1
    : handoffBy.trim().length > 1 && carrierName.trim().length > 1;

  const submit = () => {
    onSubmit({
      handoffAt: new Date().toISOString(),
      handoffBy: handoffBy.trim(),
      mode,
      carrierName: mode === "carrier_pickup" ? carrierName.trim() : undefined,
      carrierTrackingNumber: mode === "carrier_pickup" ? trackingNumber.trim() || undefined : undefined,
      pickupAddress: mode === "carrier_pickup" ? pickupAddress.trim() || undefined : undefined,
      note: note.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog" aria-modal="true" aria-labelledby="handoff-title"
    >
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <header className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900">
          <h2 id="handoff-title" className="font-black text-lg text-slate-900 dark:text-white">
            {t("admin.recordHandoffTitle")}
          </h2>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">
            <XIcon className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5 space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 text-sm">
            <p className="font-bold text-slate-900 dark:text-white">{sub.id}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {order.customer.fullName} — {order.customer.city}
            </p>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              {t("admin.handoffMode")}
            </label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                type="button"
                onClick={() => setMode("home_delivery")}
                className={
                  "p-3 rounded-xl border-2 text-left transition " +
                  (mode === "home_delivery"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300")
                }
              >
                <Truck className="w-5 h-5 mb-1 text-emerald-600" />
                <p className="font-bold text-sm text-slate-900 dark:text-white">{t("admin.modeHome")}</p>
                <p className="text-[11px] text-slate-500">{t("admin.modeHomeDesc")}</p>
              </button>
              <button
                type="button"
                onClick={() => setMode("carrier_pickup")}
                className={
                  "p-3 rounded-xl border-2 text-left transition " +
                  (mode === "carrier_pickup"
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                    : "border-slate-200 dark:border-slate-700 hover:border-slate-300")
                }
              >
                <Building2 className="w-5 h-5 mb-1 text-blue-600" />
                <p className="font-bold text-sm text-slate-900 dark:text-white">{t("admin.modePickup")}</p>
                <p className="text-[11px] text-slate-500">{t("admin.modePickupDesc")}</p>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="handoff-by" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("admin.handoffBy")} *
            </label>
            <input
              id="handoff-by"
              value={handoffBy}
              onChange={(e) => setHandoffBy(e.target.value)}
              placeholder={mode === "home_delivery" ? "Nom du livreur KamerShop" : "Votre nom"}
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          {mode === "carrier_pickup" && (
            <>
              <div>
                <label htmlFor="carrier" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("admin.carrierName")} *
                </label>
                <input
                  id="carrier"
                  value={carrierName}
                  onChange={(e) => setCarrierName(e.target.value)}
                  placeholder="Ex : Buca Voyages, General Express, Vatican Express..."
                  list="carrier-suggestions"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
                <datalist id="carrier-suggestions">
                  <option value="Buca Voyages" />
                  <option value="General Express" />
                  <option value="Vatican Express" />
                  <option value="Touristique Express" />
                  <option value="Garanti Express" />
                </datalist>
              </div>

              <div>
                <label htmlFor="tracking" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("admin.trackingNumber")}
                </label>
                <input
                  id="tracking"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Ex : BUCA-25030-4521"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {t("admin.trackingNumberHint")}
                </p>
              </div>

              <div>
                <label htmlFor="pickup-addr" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("admin.pickupAddress")}
                </label>
                <input
                  id="pickup-addr"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder={`Ex : Agence ${carrierName || "Buca"} de ${order.customer.city}, Carrefour XXX`}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="note" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t("admin.handoffNote")}
            </label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Ex : colis en bon état, signé par le voisin..."
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          {/* Bandeau récapitulatif */}
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">
                {mode === "home_delivery" ? t("admin.handoffSummaryHome") : t("admin.handoffSummaryPickup")}
              </p>
              <p className="mt-0.5">
                Le client sera notifié par email et aura{" "}
                <strong>{mode === "home_delivery" ? "3 jours" : "7 jours"}</strong>{" "}
                pour contester. Sans contestation, le paiement de{" "}
                <strong>{formatPrice(sub.sellerPayout)}</strong> sera libéré à{" "}
                <strong>{sub.sellerName}</strong>.
              </p>
            </div>
          </div>
        </div>

        <footer className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2 bg-slate-50 dark:bg-slate-800 sticky bottom-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={submit}
            disabled={!valid}
            className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
          >
            <CheckCircle2 className="w-4 h-4" /> {t("admin.confirmHandoff")}
          </button>
        </footer>
      </div>
    </div>
  );
}

function camelize(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
