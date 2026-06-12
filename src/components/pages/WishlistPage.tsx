import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Heart, ArrowLeft, ShoppingBag, ShoppingCart, Trash2,
  Star, Flame,
} from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import ProductImage from "../ui/ProductImage";

interface Props {
  onBack: () => void;
}

export default function WishlistPage({ onBack }: Props) {
  const { t } = useTranslation();
  const user = useStore((s) => s.currentUser);
  const products = useStore((s) => s.products);
  const wishlistByUser = useStore((s) => s.wishlistByUser);
  const toggleWishlist = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);

  // Récupère les ids favoris de l'utilisateur courant
  const ids = useMemo(
    () => (user ? wishlistByUser[user.id] || [] : []),
    [wishlistByUser, user],
  );

  // Récupère les produits correspondants
  const items = useMemo(
    () => products.filter((p) => ids.includes(p.id)),
    [products, ids],
  );

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <Heart className="w-14 h-14 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
        <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">
          {t("wishlist.loginRequired")}
        </h2>
        <button
          onClick={onBack}
          className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-full text-sm"
        >
          {t("nav.backToShop")}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Bouton retour */}
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 mb-6 font-medium transition"
      >
        <ArrowLeft className="w-4 h-4" />
        {t("nav.backToShop")}
      </button>

      {/* En-tête */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
          <Heart className="w-6 h-6 text-red-500 fill-red-500" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {t("wishlist.title")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {items.length > 0
              ? t("wishlist.count", { n: items.length })
              : t("wishlist.empty")}
          </p>
        </div>
      </div>

      {/* Liste vide */}
      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl py-20 text-center">
          <Heart className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
          <p className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-1">
            {t("wishlist.emptyTitle")}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {t("wishlist.emptyHint")}
          </p>
          <button
            onClick={onBack}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            {t("wishlist.browse")}
          </button>
        </div>
      ) : (
        <>
          {/* Bouton vider tout */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => items.forEach((p) => toggleWishlist(p.id))}
              className="text-xs text-red-600 dark:text-red-400 hover:underline font-bold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t("wishlist.clearAll")}
            </button>
          </div>

          {/* Grille produits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {items.map((product) => {
              const discount =
                product.oldPrice && product.oldPrice > product.price
                  ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
                  : 0;
              const outOfStock = product.stock <= 0;

              return (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 hover:shadow-lg transition overflow-hidden flex flex-col"
                >
                  {/* Image */}
                  <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-900 flex items-center justify-center overflow-hidden">
                    <ProductImage
                      product={product}
                      iconClassName="w-20 h-20 text-emerald-600 dark:text-emerald-400"
                    />

                    {/* Badges */}
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      {product.featured && (
                        <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3 h-3 fill-white" />
                          {t("catalog.featuredBadge")}
                        </span>
                      )}
                      {discount > 0 && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          -{discount}%
                        </span>
                      )}
                    </div>

                    {/* Bouton retirer du favori (top-right) */}
                    <button
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={t("wishlist.remove")}
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-700 shadow flex items-center justify-center transition"
                    >
                      <Heart className="w-4 h-4 text-red-500 fill-red-500" />
                    </button>

                    {outOfStock && (
                      <div className="absolute inset-0 bg-white/80 dark:bg-black/60 flex items-center justify-center">
                        <span className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                          {t("catalog.outOfStock")}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Infos */}
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                      {t(`category.${product.category}`)}
                    </p>
                    <h3 className="font-bold text-slate-900 dark:text-white mt-1 line-clamp-2 min-h-[2.5rem] text-sm">
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 flex-1">
                      {product.description}
                    </p>

                    {/* Prix */}
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-lg font-black text-slate-900 dark:text-white">
                        {formatPrice(product.price)}
                      </span>
                      {product.oldPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          {formatPrice(product.oldPrice)}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex flex-col gap-2">
                      <button
                        onClick={() => addToCart(product)}
                        disabled={outOfStock}
                        className="w-full bg-slate-900 dark:bg-slate-700 hover:bg-emerald-600 dark:hover:bg-emerald-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {t("catalog.add")}
                      </button>

                      <button
                        onClick={() => toggleWishlist(product.id)}
                        className="w-full text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 py-1.5 rounded-lg flex items-center justify-center gap-1 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t("wishlist.remove")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
