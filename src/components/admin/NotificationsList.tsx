import { useTranslation } from "react-i18next";
import { Bell, ShoppingBag, Users, Info, CheckCheck } from "lucide-react";
import { useStore } from "../../data/store";
import type { AdminTab } from "./AdminSidebar";

interface Props {
  onNavigate: (t: AdminTab) => void;
}

export default function NotificationsList({ onNavigate }: Props) {
  const { t } = useTranslation();
  const notifications = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markNotificationRead);
  const markAll = useStore((s) => s.markAllNotificationsRead);

  const iconFor = (type: string) => {
    if (type === "seller_request") return Users;
    if (type === "new_order") return ShoppingBag;
    return Info;
  };

  const handleClick = (id: string, type: string) => {
    markRead(id);
    if (type === "seller_request") onNavigate("sellers");
    else if (type === "new_order") onNavigate("orders");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.notificationsTitle")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {notifications.length} - {notifications.filter((n) => !n.read).length} non lue(s)
          </p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            onClick={markAll}
            className="text-sm font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            <CheckCheck className="w-4 h-4" /> {t("admin.markAllRead")}
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {notifications.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Bell className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
            <p className="font-semibold">{t("admin.noNotifications")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => {
              const Icon = iconFor(n.type);
              return (
                <li
                  key={n.id}
                  onClick={() => handleClick(n.id, n.type)}
                  className={
                    "p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-start gap-3 " +
                    (!n.read ? "bg-emerald-50/40 dark:bg-emerald-900/10" : "")
                  }
                >
                  <div className={
                    "w-10 h-10 rounded-lg flex items-center justify-center shrink-0 " +
                    (n.type === "seller_request"
                      ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300"
                      : n.type === "new_order"
                      ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-300"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300")
                  }>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      {n.title}
                      {!n.read && <span className="w-2 h-2 bg-emerald-500 rounded-full" />}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {n.type === "seller_request" && (
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0 mt-2">
                      {t("admin.viewRequest")} &rarr;
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
