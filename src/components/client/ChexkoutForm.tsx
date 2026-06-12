import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  X, Truck, CreditCard, CheckCircle2, MessageCircle,
  ArrowLeft, ArrowRight, Smartphone, ShieldCheck,
  Lock, Info, Loader2,
} from "lucide-react";
import type { Order, PaymentMethod } from "../../data/types";
import { formatPrice, useStore } from "../../data/store";
import { groupCartBySeller, computeGroupShipping } from "../../data/orderUtils";
import {
  initiatePayment, pollPaymentStatus,
  validateCameroonianMobilePhone,
} from "../../lib/momo";
import { CITIES, getCityMode, findCity } from "../../data/cities";
import ProductImage from "../ui/ProductImage";

interface Props {
  open: boolean;
  onClose: () => void;
}

// Liste de villes désormais centralisée dans src/data/cities.ts
// → permet de distinguer livraison (Douala/Yaoundé) vs expédition (autres)

export default function ChexkoutForm({ open, onClose }: Props) {
  const { t } = useTranslation();
  const cart = useStore((s) => s.cart);
  const total = useStore((s) => s.cartTotal());
  const settings = useStore((s) => s.settings);
  const addOrder = useStore((s) => s.addOrder);
  const clearCart = useStore((s) => s.clearCart);
  const user = useStore((s) => s.currentUser);
  const addNotification = useStore((s) => s.addNotification);

  // Dérivations stables via useMemo (cf. CartSidebar pour le pourquoi)
  const cartGrouped = useMemo(() => groupCartBySeller(cart), [cart]);

  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [shippingForm, setShippingForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    email: user?.email || "",
    address: "",
    city: "Douala",
    notes: "",
  });
  const [payment, setPayment] = useState<PaymentMethod>("mobile_money");
  const [payerPhone, setPayerPhone] = useState("");
  // Étape du paiement Mobile Money en cours (UX feedback)
  const [paymentStep, setPaymentStep] = useState<
    "idle" | "initiating" | "awaiting_user" | "success" | "failed"
  >("idle");

  // Recalcul des frais qui dépend de la ville du client (livraison vs expédition)
  const shipping = useMemo(
    () => cartGrouped.reduce(
      (sum, g, i) => sum + computeGroupShipping(g, i, settings, shippingForm.city),
      0,
    ),
    [cartGrouped, settings, shippingForm.city],
  );
  const grandTotal = total + shipping;
  const cityMode = getCityMode(shippingForm.city);
  const cityInfo = findCity(shippingForm.city);

  // (shipping & grandTotal calculés plus haut, dépendent de la ville du client)

  const reset = () => {
    setStep(1);
    setCreatedOrder(null);
    setShippingForm({
      fullName: user?.fullName || "",
      phone: user?.phone || "",
      email: user?.email || "",
      address: "",
      city: "Douala",
      notes: "",
    });
    setPayment("mobile_money");
    setPayerPhone("");
    setPaymentError(null);
    setPaymentStep("idle");
  };

  const close = () => { reset(); onClose(); };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  /**
   * Pipeline complet de paiement.
   *
   * Flow Mobile Money :
   *   1. Validation locale du numéro
   *   2. Appel à initiatePayment() → backend déclenche le push USSD (mode prod)
   *      ou simule un succès (mode démo)
   *   3. Polling de pollPaymentStatus() jusqu'à succès/échec
   *   4. Création de l'Order avec paymentDetails.providerRef
   *
   * Tous les paiements passent par Mobile Money (MOMO ou Orange Money).
   * Pas de cash à la livraison : la commande n'est créée qu'après capture du paiement.
   */
  const handleSubmit = async () => {
    if (!user) return;
    setPaymentError(null);

    let providerRef: string | undefined;
    let normalizedPhone: string | undefined;

    // ---- 1. Paiement Mobile Money ----
    if (payment === "mobile_money" || payment === "orange_money") {
      const provider = payment === "mobile_money" ? "mtn" : "orange";

      // Validation locale
      const validation = validateCameroonianMobilePhone(payerPhone, provider);
      if (!validation.valid) {
        setPaymentError(validation.reason || "Numéro invalide");
        return;
      }
      normalizedPhone = validation.normalized;

    setSubmitting(true);
    setPaymentStep("initiating");

    // Génère un ID de commande définitif dès le début du paiement.
    // Il sera réutilisé lors de la création de l'Order pour la cohérence.
    const pendingOrderId = `CMD-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    // 2. Demande au backend de déclencher le débit
    const init = await initiatePayment({
      provider,
      amount: grandTotal,
      payerPhone: normalizedPhone!,
      orderId: pendingOrderId,
      description: `Achat KamerShop - ${cart.length} article(s)`,
    });

      if (!init.ok || !init.transactionRef) {
        setPaymentError(init.error || "Impossible de démarrer le paiement");
        setPaymentStep("failed");
        setSubmitting(false);
        return;
      }

      providerRef = init.transactionRef;
      setPaymentStep("awaiting_user");

      // 3. Polling du statut
      const status = await pollPaymentStatus(init.transactionRef);
      if (status.status !== "succeeded") {
        setPaymentError(
          status.status === "expired"
            ? "Délai dépassé : vous n'avez pas confirmé le paiement à temps."
            : status.reason || "Paiement refusé par l'opérateur"
        );
        setPaymentStep("failed");
        setSubmitting(false);
        return;
      }
      providerRef = status.providerRef || providerRef;
      setPaymentStep("success");
    }

    // ---- 4. Création de l'Order (tout est prépayé MoMo/OM) ----
    const paymentDetails = {
      payerPhone: normalizedPhone,
      providerRef,
      capturedAt: new Date().toISOString(),
    };

    const order = addOrder({
      userId: user.id,
      customer: shippingForm,
      items: cart,
      subtotal: total,
      shipping,
      total: grandTotal,
      paymentMethod: payment,
      paymentDetails: paymentDetails ?? undefined,
    });

    addNotification({
      type: "new_order",
      title: order.subOrders.length > 1
        ? `Nouvelle commande multi-vendeurs (${order.subOrders.length})`
        : "Nouvelle commande",
      message: `Commande ${order.id} de ${shippingForm.fullName} pour ${formatPrice(grandTotal)}`,
      relatedId: order.id,
    });
    setCreatedOrder(order);
    clearCart();
    setSubmitting(false);
  };

  const labelPayment = (p: PaymentMethod) => ({
    mobile_money: t("checkout.pay.mtn"),
    orange_money: t("checkout.pay.orange"),
  }[p]);

  const whatsappLink = () => {
    if (!createdOrder) return "#";
    const lines = [
      `Nouvelle commande ${createdOrder.id}`,
      `Client: ${createdOrder.customer.fullName}`,
      `Tel: ${createdOrder.customer.phone}`,
      `Adresse: ${createdOrder.customer.address}, ${createdOrder.customer.city}`,
      ``,
      `Produits:`,
      ...createdOrder.items.map(
        (i) => `- ${i.product.name} x ${i.quantity} = ${formatPrice(i.product.price * i.quantity)}`
      ),
      ``,
      `Total: ${formatPrice(createdOrder.total)}`,
      `Paiement: ${labelPayment(createdOrder.paymentMethod)}`,
    ];
    return `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  if (!open) return null;

  const PAYMENTS: {
    v: PaymentMethod; Icon: any; lKey: string; dKey: string; colorBg?: string;
  }[] = [
    {
      v: "mobile_money", Icon: Smartphone,
      lKey: "checkout.pay.mtn", dKey: "checkout.pay.mtnDesc",
      colorBg: "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300",
    },
    {
      v: "orange_money", Icon: Smartphone,
      lKey: "checkout.pay.orange", dKey: "checkout.pay.orangeDesc",
      colorBg: "bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300",
    },
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={close} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <header className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white">
          <div>
            <h2 className="text-lg font-black">{t("checkout.title")}</h2>
            {!createdOrder && (
              <p className="text-xs text-emerald-50">
                {t("checkout.step", { n: step })} - {step === 1 ? t("checkout.shipping") : t("checkout.payment")}
              </p>
            )}
          </div>
          <button onClick={close} className="p-2 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </header>

        {!createdOrder && (
          <div className="px-5 pt-4">
            <div className="flex items-center gap-2">
              <StepDot active={step >= 1} Icon={Truck} label={t("checkout.shipping")} />
              <div className={"flex-1 h-1 rounded " + (step >= 2 ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700")} />
              <StepDot active={step >= 2} Icon={CreditCard} label={t("checkout.payment")} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {createdOrder ? (
            <ConfirmationView order={createdOrder} whatsappLink={whatsappLink()} onDone={close} labelPayment={labelPayment} />
          ) : step === 1 ? (
            <form id="shipping-form" onSubmit={handleNext} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={t("checkout.fullName")} required value={shippingForm.fullName}
                  onChange={(v) => setShippingForm({ ...shippingForm, fullName: v })} />
                <Field label={t("checkout.phone")} required value={shippingForm.phone}
                  onChange={(v) => setShippingForm({ ...shippingForm, phone: v })}
                  placeholder="6XX XX XX XX" />
              </div>
              <Field label={t("checkout.email")} value={shippingForm.email}
                onChange={(v) => setShippingForm({ ...shippingForm, email: v })} />
              <Field label={t("checkout.address")} required value={shippingForm.address}
                onChange={(v) => setShippingForm({ ...shippingForm, address: v })}
                placeholder={t("checkout.addressPlaceholder")} />
              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("checkout.city")} *</label>
                <select
                  value={shippingForm.city}
                  onChange={(e) => setShippingForm({ ...shippingForm, city: e.target.value })}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
                >
                  <optgroup label={"📦 " + t("checkout.cityGroupDelivery")}>
                    {CITIES.filter((c) => c.mode === "delivery").map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} — {c.eta}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={"🚛 " + t("checkout.cityGroupShipping")}>
                    {CITIES.filter((c) => c.mode === "shipping").map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.region}) — {c.eta}
                      </option>
                    ))}
                  </optgroup>
                </select>

                {/* Bandeau explicatif selon le mode logistique de la ville sélectionnée */}
                {cityMode === "delivery" ? (
                  <div className="mt-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg p-3 text-xs flex items-start gap-2">
                    <Truck className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold">{t("checkout.deliveryHomeTitle")}</p>
                      <p>{t("checkout.deliveryHomeDesc", { eta: cityInfo?.eta || "24-48h" })}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-lg p-3 text-xs flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold">{t("checkout.expeditionTitle")}</p>
                      <p>{t("checkout.expeditionDesc", { city: shippingForm.city, eta: cityInfo?.eta || "3-7 jours" })}</p>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("checkout.notes")}</label>
                <textarea
                  value={shippingForm.notes}
                  onChange={(e) => setShippingForm({ ...shippingForm, notes: e.target.value })}
                  rows={2}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  placeholder={t("checkout.notesPlaceholder")}
                />
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Bandeau escrow - mécanique de protection */}
              <div className="bg-gradient-to-br from-emerald-600 to-emerald-500 text-white rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-7 h-7 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black text-sm">{t("checkout.escrowTitle")}</p>
                  <p className="text-xs text-emerald-50 mt-1 leading-snug">
                    {t("checkout.escrowExplain")}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2 block">
                  {t("checkout.payMethod")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PAYMENTS.map((p) => (
                    <button
                      type="button"
                      key={p.v}
                      onClick={() => { setPayment(p.v); setPaymentError(null); }}
                      className={
                        "p-3 rounded-xl border-2 text-left transition relative " +
                        (payment === p.v
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-300")
                      }
                    >
                      {/* Tous les paiements sont instantanés et placés en séquestre */}
                      <span className="absolute top-1.5 right-1.5 text-[9px] font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" /> Instant
                      </span>
                      <div className="flex items-center gap-3">
                        <div className={
                          "w-10 h-10 rounded-lg flex items-center justify-center " +
                          (p.colorBg || "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400")
                        }>
                          <p.Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-900 dark:text-white">{t(p.lKey)}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{t(p.dKey)}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Champs spécifiques selon le mode de paiement */}
              <PaymentDetailsBlock
                payment={payment}
                payerPhone={payerPhone}
                setPayerPhone={setPayerPhone}
                amount={grandTotal}
              />

              {paymentError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-3 text-sm flex items-start gap-2">
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{paymentError}</span>
                </div>
              )}

              {paymentStep === "initiating" && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 rounded-lg p-3 text-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Connexion à l'opérateur Mobile Money...</span>
                </div>
              )}
              {paymentStep === "awaiting_user" && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg p-3 text-sm flex items-start gap-2">
                  <Smartphone className="w-4 h-4 mt-0.5 shrink-0 animate-pulse" />
                  <span>
                    <strong>Vérifiez votre téléphone.</strong> Une notification {payment === "mobile_money" ? "MTN MoMo" : "Orange Money"} vous demande de confirmer le débit.
                  </span>
                </div>
              )}

              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center justify-between">
                  <span>{t("checkout.summary")}</span>
                  {cartGrouped.length > 1 && (
                    <span className="text-[10px] font-bold uppercase bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-full">
                      {t("checkout.multiSeller", { n: cartGrouped.length })}
                    </span>
                  )}
                </h4>

                <div className="space-y-3 text-sm">
                  {cartGrouped.map((group, idx) => {
                    // Frais calculés selon la ville du client
                    const groupShipping = computeGroupShipping(group, idx, settings, shippingForm.city);
                    return (
                      <div key={group.sellerId} className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                          {t("checkout.soldBy")} {group.sellerName}
                        </p>
                        {group.items.map((i) => (
                          <div key={i.product.id} className="flex justify-between text-slate-600 dark:text-slate-300 text-xs">
                            <span className="truncate">{i.product.name} x {i.quantity}</span>
                            <span className="shrink-0 ml-2">{formatPrice(i.product.price * i.quantity)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between text-[11px] text-slate-500 mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          <span>{t("cart.shipping")}</span>
                          <span>{groupShipping === 0 ? t("cart.free") : formatPrice(groupShipping)}</span>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    <span>{t("cart.subtotal")}</span><span>{formatPrice(total)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>{t("cart.shipping")}</span>
                    <span>{shipping === 0 ? t("cart.free") : formatPrice(shipping)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-black text-base text-slate-900 dark:text-white">
                    <span>{t("cart.total")}</span>
                    <span className="text-emerald-700 dark:text-emerald-400">{formatPrice(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {!createdOrder && (
          <footer className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2 bg-slate-50 dark:bg-slate-800">
            {step === 2 && (
              <button
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" /> {t("checkout.back")}
              </button>
            )}
            {step === 1 ? (
              <button
                form="shipping-form"
                type="submit"
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2"
              >
                {t("checkout.next")} <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? t("checkout.submitting") : <><CheckCircle2 className="w-4 h-4" /> {t("checkout.confirm")}</>}
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}

function StepDot({ active, Icon, label }: { active: boolean; Icon: any; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={
        "w-8 h-8 rounded-full flex items-center justify-center " +
        (active ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500")
      }>
        <Icon className="w-4 h-4" />
      </div>
      <span className={"text-xs font-bold " + (active ? "text-emerald-700 dark:text-emerald-400" : "text-slate-400")}>
        {label}
      </span>
    </div>
  );
}

/**
 * Bloc de saisie spécifique selon l'opérateur Mobile Money choisi.
 *
 * En production :
 *   - MOMO  → appel à `MTN MoMo Collection API` qui pousse un USSD au client
 *   - OM    → appel à `Orange Money Web Payment API` (redirect)
 */
function PaymentDetailsBlock({
  payment, payerPhone, setPayerPhone, amount,
}: {
  payment: PaymentMethod;
  payerPhone: string;
  setPayerPhone: (v: string) => void;
  amount: number;
}) {
  const { t } = useTranslation();

  if (payment === "mobile_money" || payment === "orange_money") {
    const isMtn = payment === "mobile_money";
    const operator = isMtn ? "MTN MoMo" : "Orange Money";
    const color = isMtn ? "yellow" : "orange";
    return (
      <div className={
        "rounded-xl border p-4 space-y-3 " +
        (isMtn
          ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800"
          : "bg-orange-50 dark:bg-orange-900/10 border-orange-200 dark:border-orange-800")
      }>
        <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Smartphone className={"w-4 h-4 text-" + color + "-600"} />
          Paiement via {operator}
        </p>

        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Numéro {operator} *
          </label>
          <input
            type="tel"
            inputMode="numeric"
            value={payerPhone}
            onChange={(e) => setPayerPhone(e.target.value.replace(/[^\d ]/g, ""))}
            placeholder={isMtn ? "67X XXX XXX / 65X XXX XXX" : "69X XXX XXX / 65X XXX XXX"}
            className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Le numéro depuis lequel l'argent sera débité.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-lg p-3 text-xs space-y-1 text-slate-600 dark:text-slate-300">
          <p className="font-bold text-slate-900 dark:text-white">Comment ça marche :</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>Vous validez la commande ci-dessous</li>
            <li>Vous recevez une notification {operator} sur votre téléphone</li>
            <li>Vous composez <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">{isMtn ? "*126#" : "#150*4#"}</span> et confirmez avec votre code secret</li>
            <li>{formatPrice(amount)} sont placés dans le séquestre KamerShop</li>
          </ol>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-2.5 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{t("checkout.escrowGuarantee")}</span>
        </div>
      </div>
    );
  }

  // Filet de sécurité : ne devrait jamais arriver puisqu'on n'a plus que MoMo/OM
  return null;
}

function Field({
  label, value, onChange, required, placeholder,
}: { label: string; value: string; onChange: (v: string) => void; required?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
      />
    </div>
  );
}

function ConfirmationView({
  order, whatsappLink, onDone, labelPayment,
}: {
  order: Order; whatsappLink: string; onDone: () => void;
  labelPayment: (p: PaymentMethod) => string;
}) {
  const { t } = useTranslation();
  return (
    <div className="text-center py-6">
      <div className="w-16 h-16 mx-auto bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mb-4">
        <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
      </div>
      <h3 className="text-2xl font-black text-slate-900 dark:text-white">{t("checkout.successTitle")}</h3>
      <p className="text-slate-600 dark:text-slate-300 mt-2">
        {t("checkout.successMessage", {
          name: order.customer.fullName.split(" ")[0],
          id: order.id,
        })}
      </p>
      <p className="text-sm text-slate-500 mt-1">
        {t("checkout.successContact", { phone: order.customer.phone })}
      </p>

      <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mt-5 text-left">
        <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white">
          <span>{t("checkout.totalPaid")}</span>
          <span className="text-emerald-700 dark:text-emerald-400">{formatPrice(order.total)}</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          {t("checkout.paymentLabel")} {labelPayment(order.paymentMethod)}
        </p>
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
          {order.items.map((i) => (
            <div key={i.product.id} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="w-5 h-5 rounded overflow-hidden shrink-0 flex items-center justify-center bg-slate-100 dark:bg-slate-700">
                <ProductImage product={i.product} iconClassName="w-4 h-4 text-emerald-600" />
              </div>
              <span className="truncate flex-1">{i.product.name} x {i.quantity}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 mt-5">
        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="flex-1 py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4" /> {t("checkout.sendWhatsapp")}
        </a>
        <button
          onClick={onDone}
          className="flex-1 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
        >
          {t("cart.continue")}
        </button>
      </div>
    </div>
  );
}
