import { useTranslation } from "react-i18next";
import {
  Clock, CheckCircle2, Package, Truck, MapPin, ShieldCheck,
  AlertCircle, XCircle, PackageCheck,
} from "lucide-react";
import type { OrderStatus, TimelineEvent } from "../../data/types";

const ICON_MAP: Record<OrderStatus, any> = {
  pending: Clock,
  confirmed: ShieldCheck,
  awaiting_pickup: PackageCheck,
  picked_up: Package,
  in_transit: Truck,
  out_for_delivery: MapPin,
  delivered_pending_confirmation: AlertCircle,
  delivered: CheckCircle2,
  delivery_failed: XCircle,
  refused: XCircle,
  cancelled: XCircle,
  disputed: AlertCircle,
};

const ICON_COLOR: Record<OrderStatus, string> = {
  pending: "text-amber-500 bg-amber-50 dark:bg-amber-900/30",
  confirmed: "text-blue-500 bg-blue-50 dark:bg-blue-900/30",
  awaiting_pickup: "text-indigo-500 bg-indigo-50 dark:bg-indigo-900/30",
  picked_up: "text-purple-500 bg-purple-50 dark:bg-purple-900/30",
  in_transit: "text-purple-500 bg-purple-50 dark:bg-purple-900/30",
  out_for_delivery: "text-cyan-500 bg-cyan-50 dark:bg-cyan-900/30",
  delivered_pending_confirmation: "text-orange-500 bg-orange-50 dark:bg-orange-900/30",
  delivered: "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30",
  delivery_failed: "text-red-500 bg-red-50 dark:bg-red-900/30",
  refused: "text-red-500 bg-red-50 dark:bg-red-900/30",
  cancelled: "text-slate-500 bg-slate-100 dark:bg-slate-800",
  disputed: "text-rose-500 bg-rose-50 dark:bg-rose-900/30",
};

export default function OrderTimeline({ timeline }: { timeline: TimelineEvent[] }) {
  const { t } = useTranslation();

  if (!timeline || timeline.length === 0) return null;

  // Plus récent en premier
  const events = [...timeline].reverse();

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-3 border border-slate-200 dark:border-slate-800">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
        {t("delivery.timeline")}
      </p>
      <ol className="space-y-3">
        {events.map((ev, i) => {
          const Icon = ICON_MAP[ev.status] || Clock;
          const colorCls = ICON_COLOR[ev.status] || "text-slate-500 bg-slate-50";
          const isFirst = i === 0; // = le plus récent
          return (
            <li key={i} className="flex gap-3">
              <div className="relative shrink-0">
                <div className={
                  "w-8 h-8 rounded-full flex items-center justify-center " + colorCls +
                  (isFirst ? " ring-2 ring-offset-2 ring-emerald-400 dark:ring-offset-slate-900" : "")
                }>
                  <Icon className="w-4 h-4" />
                </div>
                {i < events.length - 1 && (
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 w-px h-full bg-slate-200 dark:bg-slate-700" />
                )}
              </div>
              <div className="flex-1 pb-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t(`status.${camelize(ev.status)}`)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {new Date(ev.at).toLocaleString()} ·{" "}
                  <span className="font-medium">{t(`delivery.timelineBy.${ev.by}`)}</span>
                  {ev.byName && <> ({ev.byName})</>}
                </p>
                {ev.note && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 italic mt-0.5">"{ev.note}"</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function camelize(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}
