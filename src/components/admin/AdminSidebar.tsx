import { useTranslation } from "react-i18next";
import {
  LayoutDashboard, Package, ShoppingBag, Settings, X,
  Users, Bell, Mail, Wallet,
} from "lucide-react";
import { cn } from "../../utils/cn";
import { useStore } from "../../data/store";

export type AdminTab =
  | "dashboard"
  | "products"
  | "orders"
  | "wallet"
  | "sellers"
  | "notifications"
  | "emails"
  | "settings";

interface Props {
  current: AdminTab;
  onChange: (t: AdminTab) => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function AdminSidebar({ current, onChange, mobileOpen, onMobileClose }: Props) {
  const { t } = useTranslation();
  const unread = useStore((s) => s.unreadCount());
  const pendingSellers = useStore((s) =>
    s.users.filter((u) => u.role === "seller" && u.sellerStatus === "pending").length
  );

  const ITEMS: { id: AdminTab; Icon: any; badge?: number }[] = [
    { id: "dashboard", Icon: LayoutDashboard },
    { id: "products", Icon: Package },
    { id: "orders", Icon: ShoppingBag },
    { id: "wallet", Icon: Wallet },
    { id: "sellers", Icon: Users, badge: pendingSellers },
    { id: "notifications", Icon: Bell, badge: unread },
    { id: "emails", Icon: Mail },
    { id: "settings", Icon: Settings },
  ];

  const content = (
    <nav className="p-3 space-y-1">
      {ITEMS.map((it) => (
        <button
          key={it.id}
          onClick={() => { onChange(it.id); onMobileClose(); }}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition relative",
            current === it.id
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          )}
        >
          <it.Icon className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-left">{t(`admin.${it.id}`)}</span>
          {it.badge ? (
            <span className={cn(
              "min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center",
              current === it.id ? "bg-white text-emerald-700" : "bg-red-500 text-white"
            )}>
              {it.badge}
            </span>
          ) : null}
        </button>
      ))}
    </nav>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-16 h-[calc(100vh-4rem)]">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t("admin.title")}
          </p>
        </div>
        {content}
      </aside>

      {mobileOpen && (
        <>
          <div className="lg:hidden fixed inset-0 bg-slate-900/50 z-40" onClick={onMobileClose} />
          <aside className="lg:hidden fixed top-0 left-0 bottom-0 w-64 bg-white dark:bg-slate-900 z-50 shadow-2xl">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {t("admin.title")}
              </p>
              <button onClick={onMobileClose} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            {content}
          </aside>
        </>
      )}
    </>
  );
}
