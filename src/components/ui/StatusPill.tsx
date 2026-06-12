import { useTranslation } from "react-i18next";
import type { OrderStatus, PaymentStatus } from "../../data/types";
import { STATUS_COLOR, STATUS_LABEL_KEY } from "../../data/orderUtils";
import { ShieldCheck, AlertCircle } from "lucide-react";

export function StatusPill({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  return (
    <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full " + STATUS_COLOR[status]}>
      {t(STATUS_LABEL_KEY[status])}
    </span>
  );
}

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  awaiting_payment: "escrow.pending",
  in_escrow: "escrow.inEscrow",
  partially_released: "escrow.partiallyReleased",
  released: "escrow.released",
  refunded: "escrow.refunded",
};
const PAYMENT_COLOR: Record<PaymentStatus, string> = {
  awaiting_payment: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  in_escrow: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  partially_released: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  released: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  refunded: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation();
  const Icon = status === "refunded" ? AlertCircle : ShieldCheck;
  return (
    <span className={"text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 " + PAYMENT_COLOR[status]}>
      <Icon className="w-3 h-3" />
      {t(PAYMENT_LABEL[status])}
    </span>
  );
}

/** Badge "Argent sécurisé" pour rassurer côté client + vendeur */
export function EscrowBadge({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={"inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-full px-3 py-1 " + (compact ? "" : "")}>
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
      <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
        {t("escrow.badge")}
      </span>
    </div>
  );
}
