import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  ShoppingCart, Search, User as UserIcon, Menu, X, LogOut,
  LayoutDashboard, Store, Sun, Moon, Globe, Bell, Package, Heart, KeyRound,
} from "lucide-react";
import { useStore } from "../../data/store";
import { supabase } from "../../lib/supabase";
import { cn } from "../../utils/cn";
import type { Page } from "../../App";
import ChangePasswordModal from "../auth/ChangePasswordModal";

interface HeaderProps {
  onNavigate: (page: Page) => void;
  currentPage: string;
  search: string;
  onSearch: (s: string) => void;
}

export default function Header({
  onNavigate, currentPage, search, onSearch,
}: HeaderProps) {
  const { t, i18n } = useTranslation();
  const cartCount = useStore((s) => s.cartCount());
  const openCart = useStore((s) => s.openCart);
  const user = useStore((s) => s.currentUser);
  const setUser = useStore((s) => s.setCurrentUser);
  const settings = useStore((s) => s.settings);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);
  const unread = useStore((s) => s.unreadCount());

  const wishlistByUser = useStore((s) => s.wishlistByUser);
  // Compteur de favoris — stable car wishlistByUser est un objet
  const wishlistCount = useMemo(
    () => user ? (wishlistByUser[user.id] || []).length : 0,
    [wishlistByUser, user],
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setUserMenuOpen(false);
    onNavigate("shop");
  };

  const toggleLang = () => {
    const next = language === "fr" ? "en" : "fr";
    setLanguage(next);
    i18n.changeLanguage(next);
  };

  return (
    <>
    {showChangePwd && <ChangePasswordModal onClose={() => setShowChangePwd(false)} />}
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo */}
          <button
            onClick={() => onNavigate("shop")}
            className="flex items-center gap-2 shrink-0"
            aria-label="Accueil KamerShop"
          >
            {/* Logo image + fallback gradient si image non chargée */}
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-500 to-amber-500 flex items-center justify-center shrink-0">
              <img
                src="/logo.png"
                alt="KamerShop"
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback : masque l'image cassée, le gradient reste visible
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
            <span className="font-black text-lg text-slate-900 dark:text-white hidden sm:block">
              {settings.shopName}
            </span>
          </button>

          {/* Barre de recherche */}
          <div className="hidden md:flex flex-1 max-w-xl relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={t("header.searchPlaceholder")}
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-slate-100 dark:bg-slate-800 dark:text-white border border-transparent focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-700 focus:outline-none text-sm transition"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => onNavigate("shop")}
              className={cn(
                "hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition",
                currentPage === "shop"
                  ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              )}
            >
              <Store className="w-4 h-4" />
              {t("nav.shop")}
            </button>

            {user?.role === "admin" && (
              <button
                onClick={() => onNavigate("admin")}
                className={cn(
                  "hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition relative",
                  currentPage === "admin"
                    ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <LayoutDashboard className="w-4 h-4" />
                {t("nav.admin")}
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unread}
                  </span>
                )}
              </button>
            )}

            {/* Langue */}
            <button
              onClick={toggleLang}
              title={t("common.language")}
              className="hidden sm:flex items-center gap-1 px-2 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Globe className="w-4 h-4" />
              {language.toUpperCase()}
            </button>

            {/* Favoris — visible si connecté */}
            {user && (
              <button
                onClick={() => onNavigate("wishlist")}
                title={t("wishlist.title")}
                aria-label={`${t("wishlist.title")} (${wishlistCount})`}
                className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <Heart
                  className={
                    "w-5 h-5 transition " +
                    (wishlistCount > 0
                      ? "text-red-500 fill-red-500"
                      : "text-slate-600 dark:text-slate-300")
                  }
                />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            {/* Thème */}
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={t("common.theme")}
              aria-label={theme === "dark" ? t("common.light") : t("common.dark")}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Compte utilisateur */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 px-2 sm:px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-sm font-bold">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200 truncate max-w-[100px]">
                    {user.fullName.split(" ")[0]}
                  </span>
                </button>
                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setUserMenuOpen(false)} />
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-2 z-40"
                    >
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {user.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                        <p className="text-[10px] uppercase font-bold tracking-wider mt-1 text-emerald-700 dark:text-emerald-400">
                          {user.role === "admin" ? "Admin"
                            : user.role === "seller" ? `${t("nav.seller")} (${user.sellerStatus})`
                            : t("auth.client")}
                        </p>
                      </div>
                      {user.role === "admin" && (
                        <button
                          role="menuitem"
                          onClick={() => { onNavigate("admin"); setUserMenuOpen(false); }}
                          className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          {t("nav.dashboard")}
                          {unread > 0 && <Bell className="w-3.5 h-3.5 text-red-500 ml-auto" />}
                        </button>
                      )}
                      {user.role === "seller" && (
                        <button
                          role="menuitem"
                          onClick={() => { onNavigate("seller"); setUserMenuOpen(false); }}
                          className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                        >
                          <Store className="w-4 h-4" />
                          {t("nav.seller")}
                        </button>
                      )}
                      {user.role === "client" && (
                        <>
                          <button
                            role="menuitem"
                            onClick={() => { onNavigate("my-orders"); setUserMenuOpen(false); }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                          >
                            <Package className="w-4 h-4" />
                            {t("myOrders.title")}
                          </button>
                          <button
                            role="menuitem"
                            onClick={() => { onNavigate("wishlist"); setUserMenuOpen(false); }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                          >
                            <Heart className="w-4 h-4" />
                            {t("wishlist.title")}
                            {wishlistCount > 0 && (
                              <span className="ml-auto text-[10px] font-bold bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 px-1.5 rounded-full">
                                {wishlistCount}
                              </span>
                            )}
                          </button>
                        </>
                      )}
                      <div className="border-t border-slate-100 dark:border-slate-700 my-1" />
                      {/* Changer le mot de passe */}
                      <button
                        role="menuitem"
                        onClick={() => { setShowChangePwd(true); setUserMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                      >
                        <KeyRound className="w-4 h-4" />
                        {t("changePassword.title")}
                      </button>
                      <div className="border-t border-slate-100 dark:border-slate-700 my-1" />
                      <button
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        {t("nav.logout")}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={() => onNavigate("login")}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <UserIcon className="w-4 h-4" />
                <span className="hidden sm:block">{t("nav.login")}</span>
              </button>
            )}

            {/* Panier */}
            <button
              onClick={openCart}
              aria-label={`${t("cart.title")} (${cartCount})`}
              className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <ShoppingCart className="w-5 h-5 text-slate-700 dark:text-slate-200" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Menu mobile */}
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Barre de recherche mobile */}
        <div className="md:hidden pb-3 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("header.searchPlaceholder")}
            className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 dark:text-white focus:bg-white dark:focus:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
        </div>

        {/* Menu mobile déroulant */}
        {menuOpen && (
          <div className="md:hidden border-t border-slate-100 dark:border-slate-800 py-2 space-y-1">
            <button
              onClick={() => { onNavigate("shop"); setMenuOpen(false); }}
              className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
            >
              <Store className="w-4 h-4" /> {t("nav.shop")}
            </button>
            {user?.role === "admin" && (
              <button
                onClick={() => { onNavigate("admin"); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" /> {t("nav.dashboard")}
              </button>
            )}
            {user?.role === "client" && (
              <>
                <button
                  onClick={() => { onNavigate("my-orders"); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
                >
                  <Package className="w-4 h-4" /> {t("myOrders.title")}
                </button>
                <button
                  onClick={() => { onNavigate("wishlist"); setMenuOpen(false); }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
                >
                  <Heart className="w-4 h-4" />
                  {t("wishlist.title")}
                  {wishlistCount > 0 && (
                    <span className="ml-auto text-[10px] font-bold bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 px-1.5 rounded-full">
                      {wishlistCount}
                    </span>
                  )}
                </button>
              </>
            )}
            <button
              onClick={toggleLang}
              className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
            >
              <Globe className="w-4 h-4" /> {language === "fr" ? "English" : "Français"}
            </button>
          </div>
        )}
      </div>
    </header>
    </>
  );
}
