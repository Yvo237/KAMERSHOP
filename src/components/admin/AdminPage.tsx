import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Menu } from "lucide-react";
import AdminSidebar, { type AdminTab } from "./AdminSidebar";
import Dashboard from "./Dashboard";
import ProductList from "./ProductList";
import OrderList from "./OrderList";
import WalletView from "./WalletView";
import SellerList from "./SellerList";
import NotificationsList from "./NotificationsList";
import EmailsList from "./EmailsList";
import AdminSettings from "./AdminSettings";
import { useStore } from "../../data/store";
import { subscribeToAdminNotifications } from "../../lib/realtime";

export default function AdminPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const refreshUsers = useStore((s) => s.refreshUsers);
  const addNotification = useStore((s) => s.addNotification);

  useEffect(() => { refreshUsers(); }, [refreshUsers]);

  /**
   * Abonnement Supabase Realtime : reçoit les nouvelles notifications admin
   * insérées dans la table `admin_notifications` par n'importe quelle source
   * (Edge Function, autre onglet, webhook paiement…).
   *
   * En mode démo (pas de Supabase) → ne fait rien.
   */
  useEffect(() => {
    const unsub = subscribeToAdminNotifications((notif) => {
      // Évite les doublons si la notif vient du même onglet qui vient de l'émettre
      const existing = useStore.getState().notifications.find((n) => n.id === notif.id);
      if (!existing) addNotification(notif);
    });
    return unsub;
  }, [addNotification]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <AdminSidebar
        current={tab}
        onChange={setTab}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-x-hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden mb-4 flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          <Menu className="w-4 h-4" /> {t("admin.menuMobile")}
        </button>

        {tab === "dashboard" && <Dashboard />}
        {tab === "products" && <ProductList />}
        {tab === "orders" && <OrderList />}
        {tab === "wallet" && <WalletView />}
        {tab === "sellers" && <SellerList />}
        {tab === "notifications" && <NotificationsList onNavigate={setTab} />}
        {tab === "emails" && <EmailsList />}
        {tab === "settings" && <AdminSettings />}
      </main>
    </div>
  );
}
