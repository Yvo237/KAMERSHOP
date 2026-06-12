import { useMemo, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Package, ChevronDown, ChevronUp, ShieldCheck, MapPin, Truck,
  CheckCircle2, AlertCircle, ArrowLeft, MessageCircle,
  Clock, Info, Building2,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { SubOrder } from "../../data/types";
import ProductImage from "../ui/ProductImage";
import { StatusPill, PaymentStatusPill } from "../ui/StatusPill";
import OrderTimeline from "../ui/OrderTimeline";

interface Props {
  onBack: () => void;
  onRequireLogin?: () => void;
}

export default function MyOrdersPage({ onBack, onRequireLogin }: Props) {
  const { t } = useTranslation();
  const user = useStore((s) => s.currentUser);
  const orders = useStore((s) => s.orders);
  const settings = useStore((s) => s.settings);
  const contestDelivery = useStore((s) => s.contestDelivery);
  const confirmDeliveryNow = useStore((s) => s.confirmDeliveryNow);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [contestDialog, setContestDialog] = useState<{ orderId: string; subId: string } | null>(null);
  const [contestReason, setContestReason] = useState("");
  // Force un re-render toutes les 60s pour mettre à jour le compte à rebours
  const [, setTick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(i);
  }, []);

  const myOrders = useMemo(() => {
    if (!user) return [];
    return orders.filter((o) => o.userId === user.id);
  }, [orders, user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">
          {t("myOrders.loginRequired")}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          {t("myOrders.loginRequiredSub")}
        </p>
        <button
          onClick={onRequireLogin ?? onBack}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm"
        >
          {t("nav.login")}
        </button>
      </div>
    );
  }

  const handleContest = () => {
    if (!contestDialog) return;
    const res = contestDelivery(contestDialog.orderId, contestDialog.subId, contestReason);
    if (!res.ok) alert(res.error);
    setContestDialog(null);
    setContestReason("");
  };

  const handleConfirmNow = (orderId: string, subId: string) => {
    if (!confirm(t("myOrders.confirmNowConfirm"))) return;
    const res = confirmDeliveryNow(orderId, subId);
    if (!res.ok) alert(res.error);
  };

  const supportWa = () => {
    const msg = encodeURIComponent("Bonjour, j'ai besoin d'aide concernant ma commande...");
    return `https://wa.me/${settings.whatsappNumber}?text=${msg}`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 mb-4 font-medium"
      >
        <ArrowLeft className="w-4 h-4" /> {t("nav.backToShop")}
      </button>

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          {t("myOrders.title")}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {myOrders.length} {myOrders.length > 1 ? t("order.articles") : t("order.article")}
        </p>
      </div>

      {/* Bannière confiance */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-2xl p-4 sm:p-5 mb-6 flex items-start gap-3">
        <ShieldCheck className="w-7 h-7 mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">{t("escrow.title")}</p>
          <p className="text-emerald-50 text-sm mt-1">{t("escrow.explain")}</p>
        </div>
      </div>

      {myOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl py-16 text-center">
          <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
          <p className="font-bold text-slate-700 dark:text-slate-200">{t("myOrders.empty")}</p>
          <button
            onClick={onBack}
            className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-full text-sm"
          >
            {t("myOrders.startShopping")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {myOrders.map((o) => {
            const open = expanded === o.id;
            const pendingConfirm = o.subOrders.filter(
              (s) => s.status === "delivered_pending_confirmation"
            ).length;
            return (
              <div key={o.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 flex items-center gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-900 dark:text-white">{o.id}</p>
                      <StatusPill status={o.status} />
                      <PaymentStatusPill status={o.paymentStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(o.createdAt).toLocaleString()} · {o.subOrders.length} vendeur(s)
                    </p>
                    {pendingConfirm > 0 && (
                      <p className="text-xs font-bold text-orange-700 dark:text-orange-400 mt-1 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {pendingConfirm} colis livré(s) · vérifiez avant la confirmation auto
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-black text-emerald-700 dark:text-emerald-400">{formatPrice(o.total)}</p>
                    <p className="text-xs text-slate-500">{labelPayment(o.paymentMethod, t)}</p>
                  </div>
                  <button
                    onClick={() => setExpanded(open ? null : o.id)}
                    aria-label={open ? "Réduire" : "Voir le détail"}
                    aria-expanded={open}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {open && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-4">
                    {o.subOrders.map((sub) => (
                      <ClientSubOrderCard
                        key={sub.id}
                        sub={sub}
                        onContest={() => setContestDialog({ orderId: o.id, subId: sub.id })}
                        onConfirmNow={() => handleConfirmNow(o.id, sub.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Help link */}
      <div className="mt-8 text-center">
        <a
          href={supportWa()}
          target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 hover:underline font-bold"
        >
          <MessageCircle className="w-4 h-4" />
          Un problème ? Contactez notre support
        </a>
      </div>

      {/* Dialog contestation */}
      {contestDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4"
             role="dialog" aria-modal="true" aria-labelledby="contest-title">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setContestDialog(null)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 id="contest-title" className="font-black text-lg text-slate-900 dark:text-white mb-2 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              {t("myOrders.contestTitle")}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
              {t("myOrders.contestExplain")}
            </p>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200" htmlFor="contest-reason">
              {t("myOrders.contestReason")} *
            </label>
            <textarea
              id="contest-reason"
              value={contestReason}
              onChange={(e) => setContestReason(e.target.value)}
              rows={4}
              placeholder={t("myOrders.contestReasonPlaceholder")}
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 text-sm mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setContestDialog(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleContest}
                disabled={!contestReason.trim()}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-50"
              >
                {t("myOrders.contestSubmit")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ClientSubOrderCard({
  sub, onContest, onConfirmNow,
}: {
  sub: SubOrder;
  onContest: () => void;
  onConfirmNow: () => void;
}) {
  const { t } = useTranslation();
  const needsAction = sub.status === "delivered_pending_confirmation";

  // Compteur jusqu'à l'auto-confirmation
  const countdown = useMemo(() => {
    if (!sub.handoff?.autoConfirmAt) return null;
    const diff = new Date(sub.handoff.autoConfirmAt).getTime() - Date.now();
    if (diff <= 0) return { expired: true, label: "Confirmation imminente" };
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    if (days > 0) return { expired: false, label: `${days}j ${hours}h` };
    return { expired: false, label: `${hours}h` };
  }, [sub.handoff?.autoConfirmAt]);

  const isHomeDelivery = sub.handoff?.mode === "home_delivery";

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-3">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
        <p className="font-bold text-sm text-slate-900 dark:text-white">{sub.sellerName}</p>
        <StatusPill status={sub.status} />
      </div>

      <ul className="divide-y divide-slate-100 dark:divide-slate-800 mb-3">
        {sub.items.map((i) => (
          <li key={i.product.id} className="flex items-center gap-2 py-1.5 text-xs text-slate-700 dark:text-slate-200">
            <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
              <ProductImage product={i.product} iconClassName="w-5 h-5 text-emerald-600" />
            </div>
            <span className="flex-1 truncate">{i.product.name}</span>
            <span className="text-slate-500">x {i.quantity}</span>
          </li>
        ))}
      </ul>

      {/* Bloc spécifique remise (handoff) */}
      {sub.handoff && needsAction && (
        <div className={
          "rounded-lg p-3 mb-3 border " +
          (isHomeDelivery
            ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"
            : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800")
        }>
          <p className={
            "font-bold text-sm mb-2 flex items-center gap-2 " +
            (isHomeDelivery ? "text-emerald-800 dark:text-emerald-300" : "text-blue-800 dark:text-blue-300")
          }>
            {isHomeDelivery ? (
              <><Truck className="w-4 h-4" /> {t("myOrders.handoffHome")}</>
            ) : (
              <><Building2 className="w-4 h-4" /> {t("myOrders.handoffPickup")}</>
            )}
          </p>

          {/* Détails du retrait pour expédition */}
          {!isHomeDelivery && (
            <div className="bg-white dark:bg-slate-900 rounded p-2 text-xs space-y-1 mb-2">
              <p><strong>{t("myOrders.carrier")} :</strong> {sub.handoff.carrierName}</p>
              {sub.handoff.pickupAddress && (
                <p className="flex items-start gap-1">
                  <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{sub.handoff.pickupAddress}</span>
                </p>
              )}
              {sub.handoff.carrierTrackingNumber && (
                <p>
                  <strong>{t("myOrders.trackingNumber")} :</strong>{" "}
                  <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                    {sub.handoff.carrierTrackingNumber}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Compteur auto-confirmation */}
          {countdown && (
            <div className={
              "rounded p-2 text-xs flex items-start gap-2 mb-2 " +
              (countdown.expired
                ? "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300"
                : "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300")
            }>
              <Clock className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">
                  {t("myOrders.autoConfirmIn", { time: countdown.label })}
                </p>
                <p className="opacity-80">
                  {t("myOrders.autoConfirmHint")}
                </p>
              </div>
            </div>
          )}

          {/* Actions client */}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={onConfirmNow}
              className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> {t("myOrders.confirmNow")}
            </button>
            <button
              onClick={onContest}
              className="flex-1 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-bold flex items-center justify-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5" /> {t("myOrders.reportProblem")}
            </button>
          </div>
        </div>
      )}

      {sub.status === "delivered" && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 mb-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5" />
          <span>
            <strong>{t("myOrders.deliveryConfirmed")}</strong>
            {sub.deliveryConfirmedAt && (
              <> · {new Date(sub.deliveryConfirmedAt).toLocaleDateString()}</>
            )}
            {sub.autoConfirmed && <> ({t("myOrders.autoConfirmedLabel")})</>}
          </span>
        </div>
      )}

      {sub.status === "disputed" && (
        <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg p-3 mb-3 text-xs text-rose-800 dark:text-rose-300">
          <p className="font-bold flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {t("myOrders.disputeOpen")}
          </p>
          {sub.refusalReason && <p className="mt-1 italic">"{sub.refusalReason}"</p>}
          <p className="mt-2 flex items-center gap-1">
            <Info className="w-3.5 h-3.5" />
            {t("myOrders.disputeInfo")}
          </p>
        </div>
      )}

      <div className="text-xs text-slate-600 dark:text-slate-300 mb-3">
        <p className="flex justify-between"><span>{t("order.subSubtotal")}</span><span>{formatPrice(sub.subtotal)}</span></p>
        <p className="flex justify-between"><span>{t("cart.shipping")}</span><span>{sub.shipping === 0 ? t("cart.free") : formatPrice(sub.shipping)}</span></p>
      </div>

      <details>
        <summary className="text-xs text-slate-500 cursor-pointer hover:text-emerald-700 font-medium">
          {t("delivery.timeline")}
        </summary>
        <div className="mt-2">
          <OrderTimeline timeline={sub.timeline} />
        </div>
      </details>
    </div>
  );
}

function labelPayment(p: string, t: any) {
  return {
    cash: t("checkout.pay.cash"),
    mobile_money: t("checkout.pay.mtn"),
    orange_money: t("checkout.pay.orange"),
  }[p] || p;
}


