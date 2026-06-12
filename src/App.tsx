import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./components/ui/Header";
import Footer from "./components/ui/Footer";
import ProductGrid from "./components/client/ProductGrid";
import CartSidebar from "./components/client/CartSidebar";
import ChexkoutForm from "./components/client/ChexkoutForm";
import Login from "./components/auth/Login";
import ForgotPassword from "./components/auth/ForgotPassword";
import ResetPassword from "./components/auth/ResetPassword";
import AdminPage from "./components/admin/AdminPage";
import SellerPage from "./components/seller/SellerPage";
import FaqPage from "./components/pages/FaqPage";
import TermsPage from "./components/pages/TermsPage";
import MyOrdersPage from "./components/pages/MyOrdersPage";
import WishlistPage from "./components/pages/WishlistPage";
import { useStore } from "./data/store";
import { supabase, supabaseClient } from "./lib/supabase";

export type Page =
  | "shop" | "admin" | "login" | "seller"
  | "faq" | "terms" | "my-orders" | "wishlist"
  | "forgot-password" | "reset-password";

// Lire les flags posés par main.tsx (avant le montage de React)
const RESET_TOKEN  = sessionStorage.getItem("kamershop_reset_token");
const RESET_FORMAT = sessionStorage.getItem("kamershop_reset_format") ?? "pkce";
const RESET_ERROR  = sessionStorage.getItem("kamershop_reset_error");

export default function App() {
  const { i18n } = useTranslation();

  const [page, setPage] = useState<Page>(
    (RESET_TOKEN || RESET_ERROR) ? "reset-password" : "shop",
  );
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [search, setSearch] = useState("");

  const setUser = useStore((s) => s.setCurrentUser);
  const user = useStore((s) => s.currentUser);
  const closeCart = useStore((s) => s.closeCart);
  const language = useStore((s) => s.language);
  const theme = useStore((s) => s.theme);
  const refreshUsers = useStore((s) => s.refreshUsers);
  const runAutoConfirmations = useStore((s) => s.runAutoConfirmations);
  const loadFromSupabase = useStore((s) => s.loadFromSupabase);

  useEffect(() => {
    // Mode reset : NE PAS charger de session, NE PAS connecter l'utilisateur
    if (RESET_TOKEN || RESET_ERROR) {
      setUser(null);
      refreshUsers();
      loadFromSupabase();
      return;
    }

    // Mode normal
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT") { setUser(null); return; }
        if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user) {
          supabase.auth.refreshProfile().then((p) => { if (p) setUser(p); });
        }
        void session;
      },
    );

    supabase.auth.refreshProfile().then((p) => setUser(p ?? null));
    refreshUsers();
    loadFromSupabase();
    return () => { subscription.unsubscribe(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (i18n.language !== language) i18n.changeLanguage(language);
  }, [language, i18n]);

  useEffect(() => {
    if (theme === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [theme]);

  useEffect(() => {
    if ((RESET_TOKEN || RESET_ERROR) && page !== "reset-password") {
      setPage("reset-password");
      return;
    }
    if (page === "admin" && user?.role !== "admin") setPage(user ? "shop" : "login");
    if (page === "seller" && user?.role !== "seller") setPage(user ? "shop" : "login");
  }, [page, user]);

  useEffect(() => {
    const id = setInterval(() => { runAutoConfirmations(); }, 60_000);
    runAutoConfirmations();
    return () => clearInterval(id);
  }, [runAutoConfirmations]);

  const clearResetSession = () => {
    sessionStorage.removeItem("kamershop_reset_token");
    sessionStorage.removeItem("kamershop_reset_error");
    sessionStorage.removeItem("kamershop_reset_is_token");
  };

  const handleResetDone = async () => {
    clearResetSession();
    await supabaseClient.auth.signOut();
    setPage("login");
    // Forcer un rechargement pour réinitialiser tous les états
    window.location.href = "/";
  };

  const handleCheckout = () => { closeCart(); setCheckoutOpen(true); };

  // En mode reset : interface minimale (pas de header/footer/cart)
  const isResetMode = !!(RESET_TOKEN || RESET_ERROR);

  // Nettoyer les flags de reset de sessionStorage (après que React a lu les valeurs)
  // On ne les supprime PAS ici car ResetPassword en a besoin pendant toute la session

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {!isResetMode && (
        <Header
          onNavigate={(p) => setPage(p)}
          currentPage={page}
          search={search}
          onSearch={(s) => { setSearch(s); setPage("shop"); }}
        />
      )}

      <main className="flex-1">
        {/* Page reset (lien email) */}
        {isResetMode && (
          <ResetPassword
            token={RESET_TOKEN ?? ""}
            format={RESET_FORMAT}
            initialError={RESET_ERROR ?? undefined}
            onDone={handleResetDone}
          />
        )}

        {/* Pages normales */}
        {!isResetMode && (
          <>
            {page === "shop" && (
              <ProductGrid search={search} onRequireLogin={() => setPage("login")} />
            )}
            {page === "login" && (
              <Login
                onBack={() => setPage("shop")}
                onSuccess={() => {
                  const u = supabase.auth.getUser();
                  if (u?.role === "admin") setPage("admin");
                  else if (u?.role === "seller") setPage("seller");
                  else setPage("shop");
                }}
                onForgotPassword={() => setPage("forgot-password")}
              />
            )}
            {page === "forgot-password" && (
              <ForgotPassword onBack={() => setPage("login")} />
            )}
            {page === "admin" && user?.role === "admin" && <AdminPage />}
            {page === "seller" && user?.role === "seller" && (
              <SellerPage onBack={() => setPage("shop")} />
            )}
            {page === "faq" && <FaqPage onBack={() => setPage("shop")} />}
            {page === "terms" && <TermsPage onBack={() => setPage("shop")} />}
            {page === "my-orders" && (
              <MyOrdersPage onBack={() => setPage("shop")} onRequireLogin={() => setPage("login")} />
            )}
            {page === "wishlist" && <WishlistPage onBack={() => setPage("shop")} />}
          </>
        )}
      </main>

      {!isResetMode && <Footer onNavigate={(p) => setPage(p)} />}
      {!isResetMode && (
        <>
          <CartSidebar onCheckout={handleCheckout} onRequireLogin={() => setPage("login")} />
          <ChexkoutForm open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
        </>
      )}
    </div>
  );
}
