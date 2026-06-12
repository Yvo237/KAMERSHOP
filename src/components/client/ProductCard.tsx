import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ShoppingCart, Star, Flame, Heart } from "lucide-react";
import type { Product } from "../../data/types";
import { formatPrice, useStore } from "../../data/store";
import ProductImage from "../ui/ProductImage";

interface Props {
  product: Product;
  /** Appelé si l'utilisateur clique sur ❤ sans être connecté */
  onRequireLogin?: () => void;
}

export default function ProductCard({ product, onRequireLogin }: Props) {
  const { t } = useTranslation();
  const addToCart = useStore((s) => s.addToCart);
  const user = useStore((s) => s.currentUser);
  const wishlistByUser = useStore((s) => s.wishlistByUser);
  const toggleWishlist = useStore((s) => s.toggleWishlist);

  // Dérivation stable avec useMemo (jamais d'appel de fn dans le sélecteur Zustand)
  const isFavourite = useMemo(
    () => user ? (wishlistByUser[user.id] || []).includes(product.id) : false,
    [wishlistByUser, user, product.id],
  );

  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  const outOfStock = product.stock <= 0;

  const handleFavourite = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      onRequireLogin?.();
      return;
    }
    toggleWishlist(product.id);
  };

  return (
    <div className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:shadow-xl transition overflow-hidden flex flex-col h-full">

      {/* ─── Zone image ─── */}
      <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-900 flex items-center justify-center overflow-hidden">
        {/* Image produit */}
        <div className="absolute inset-0 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
          <ProductImage
            product={product}
            iconClassName="w-20 h-20 text-emerald-600 dark:text-emerald-400"
          />
        </div>

        {/* Badges promo / vedette */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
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

        {/* ❤ Bouton favori — TOUJOURS VISIBLE, top-right */}
        <button
          onClick={handleFavourite}
          aria-label={isFavourite ? t("wishlist.remove") : t("wishlist.add")}
          title={isFavourite ? t("wishlist.remove") : t("wishlist.add")}
          className={
            "absolute top-2 right-2 z-10 w-9 h-9 rounded-full shadow-md flex items-center justify-center transition-all " +
            (isFavourite
              ? "bg-red-50 dark:bg-red-900/40 border border-red-200 dark:border-red-700"
              : "bg-white/95 dark:bg-slate-700/95 border border-slate-200 dark:border-slate-600 hover:bg-red-50 dark:hover:bg-red-900/30 hover:border-red-200")
          }
        >
          <Heart
            className={
              "w-4 h-4 transition-all " +
              (isFavourite ? "text-red-500 fill-red-500 scale-110" : "text-slate-500 dark:text-slate-300")
            }
          />
        </button>

        {/* Rupture de stock */}
        {outOfStock && (
          <div className="absolute inset-0 bg-white/80 dark:bg-black/70 flex items-center justify-center z-10">
            <span className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-full">
              {t("catalog.outOfStock")}
            </span>
          </div>
        )}
      </div>

      {/* ─── Infos produit ─── */}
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
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-lg font-black text-slate-900 dark:text-white">
            {formatPrice(product.price)}
          </span>
          {product.oldPrice && (
            <span className="text-xs text-slate-400 line-through">
              {formatPrice(product.oldPrice)}
            </span>
          )}
        </div>

        {/* Vendeur */}
        {product.sellerName && (
          <p className="text-[10px] text-slate-400 mt-1 truncate">
            Vendu par {product.sellerName}
          </p>
        )}

        {/* Bouton panier */}
        <button
          onClick={() => addToCart(product)}
          disabled={outOfStock}
          className="mt-3 w-full bg-slate-900 dark:bg-slate-700 hover:bg-emerald-600 dark:hover:bg-emerald-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition"
        >
          <ShoppingCart className="w-4 h-4" />
          {t("catalog.add")}
        </button>
      </div>
    </div>
  );
}
