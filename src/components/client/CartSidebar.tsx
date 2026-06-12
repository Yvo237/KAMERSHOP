import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  X, Minus, Plus, Trash2, ShoppingBag, AlertCircle, Store, Info,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import { groupCartBySeller, computeGroupShipping } from "../../data/orderUtils";
import ProductImage from "../ui/ProductImage";

interface Props {
  onCheckout: () => void;
  onRequireLogin: () => void;
}

export default function CartSidebar({ onCheckout, onRequireLogin }: Props) {
  const { t } = useTranslation();
  const open = useStore((s) => s.cartOpen);
  const close = useStore((s) => s.closeCart);
  const cart = useStore((s) => s.cart);
  const updateQty = useStore((s) => s.updateQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const clearCart = useStore((s) => s.clearCart);
  const total = useStore((s) => s.cartTotal());
  const settings = useStore((s) => s.settings);
  const user = useStore((s) => s.currentUser);

  // IMPORTANT : on s'abonne au panier (référence stable) puis on dérive avec useMemo.
  // Ne JAMAIS appeler de fonction du store qui retourne un objet/array dans le sélecteur
  // sinon Zustand voit une nouvelle ref à chaque render -> boucle infinie (React #185).
  const grouped = useMemo(() => groupCartBySeller(cart), [cart]);
  const shipping = useMemo(
    () => grouped.reduce((sum, g, i) => sum + computeGroupShipping(g, i, settings), 0),
    [grouped, settings]
  );

  if (!open) return null;

  const sellerCount = grouped.length;

  const handleCheckoutClick = () => {
    if (!user) {
      close();
      onRequireLogin();
    } else {
      onCheckout();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50"
        onClick={close}
      />
      <aside className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white dark:bg-slate-900 z-50 shadow-2xl flex flex-col">
        <header className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            {t("cart.title")} ({cart.length})
          </h2>
          <button
            onClick={close}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-200">{t("cart.empty")}</p>
              <p className="text-sm text-slate-500 mt-1">{t("cart.emptyHint")}</p>
              <button
                onClick={close}
                className="mt-5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-full text-sm transition"
              >
                {t("cart.continue")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Info multi-vendeurs */}
              {sellerCount > 1 && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{t("checkout.multiSellerInfo", { n: sellerCount })}</span>
                </div>
              )}

              {grouped.map((group) => (
                <div key={group.sellerId} className="space-y-2">
                  {sellerCount > 1 && (
                    <div className="flex items-center gap-2 px-1">
                      <Store className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        {group.sellerName}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {group.items.length} {group.items.length > 1 ? t("order.articles") : t("order.article")}
                      </span>
                    </div>
                  )}

                  {group.items.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"
                    >
                      <div className="w-16 h-16 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                        <ProductImage
                          product={item.product}
                          iconClassName="w-9 h-9 text-emerald-600 dark:text-emerald-400"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white text-sm truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500">{t(`category.${item.product.category}`)}</p>
                        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                          {formatPrice(item.product.price)}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600">
                            <button
                              onClick={() => updateQty(item.product.id, item.quantity - 1)}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-l-lg text-slate-700 dark:text-slate-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-3 text-sm font-bold text-slate-900 dark:text-white">{item.quantity}</span>
                            <button
                              onClick={() => updateQty(item.product.id, item.quantity + 1)}
                              disabled={item.quantity >= item.product.stock}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-r-lg disabled:opacity-30 text-slate-700 dark:text-slate-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg ml-auto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

              <button
                onClick={clearCart}
                className="text-xs text-red-600 hover:underline font-medium"
              >
                {t("cart.clear")}
              </button>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <footer className="border-t border-slate-200 dark:border-slate-800 p-5 space-y-3 bg-slate-50 dark:bg-slate-800">
            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
              <span>{t("cart.subtotal")}</span>
              <span className="font-semibold">{formatPrice(total)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
              <span>{t("cart.shipping")}</span>
              <span className="font-semibold">
                {shipping === 0 ? (
                  <span className="text-emerald-600">{t("cart.free")}</span>
                ) : (
                  formatPrice(shipping)
                )}
              </span>
            </div>
            {total < settings.freeShippingThreshold && (
              <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2">
                {t("cart.freeShippingHint", {
                  amount: formatPrice(settings.freeShippingThreshold - total),
                })}
              </p>
            )}
            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
              {t("cart.shippingNote")}
            </p>
            <div className="flex justify-between text-base pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="font-bold text-slate-900 dark:text-white">{t("cart.total")}</span>
              <span className="font-black text-emerald-700 dark:text-emerald-400 text-lg">
                {formatPrice(total + shipping)}
              </span>
            </div>
            {!user && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{t("cart.loginRequired")}</span>
              </div>
            )}
            <button
              onClick={handleCheckoutClick}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition"
            >
              {user ? t("cart.checkout") : t("nav.login")}
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
