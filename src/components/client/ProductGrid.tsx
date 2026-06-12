import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shield, Truck, Award, Tag, ShoppingBag, SearchX, Star } from "lucide-react";
import { useStore } from "../../data/store";
import type { Category } from "../../data/types";
import ProductCard from "./ProductCard";

const CATEGORIES: ("all" | Category)[] = [
  "all", "electronics", "fashion", "home", "beauty", "food", "sport", "kids",
];

interface Props {
  search: string;
  onRequireLogin?: () => void;
}

export default function ProductGrid({ search, onRequireLogin }: Props) {
  const { t } = useTranslation();
  const products = useStore((s) => s.products);
  const [category, setCategory] = useState<"all" | Category>("all");
  const [sort, setSort] = useState<"recent" | "price-asc" | "price-desc">("recent");

  const filtered = useMemo(() => {
    let list = products;
    if (category !== "all") list = list.filter((p) => p.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    list = [...list];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    else
      list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    return list;
  }, [products, category, search, sort]);

  const featured = useMemo(() => products.filter((p) => p.featured).slice(0, 3), [products]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-amber-500 text-white p-6 sm:p-10 mb-8">
        <div className="absolute right-6 bottom-6 opacity-20 hidden sm:block">
          <ShoppingBag className="w-40 h-40" />
        </div>
        <div className="relative max-w-2xl">
          <span className="inline-block bg-white/20 backdrop-blur text-xs font-bold px-3 py-1 rounded-full mb-3">
            {t("hero.badge")}
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight">
            {t("hero.title")}
          </h1>
          <p className="mt-3 text-emerald-50 text-sm sm:text-base">
            {t("hero.subtitle")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="#catalog"
              className="bg-white text-emerald-700 font-bold px-5 py-2.5 rounded-full hover:bg-amber-50 transition"
            >
              {t("hero.cta1")}
            </a>
            <a
              href="#promos"
              className="bg-white/15 backdrop-blur border border-white/30 text-white font-bold px-5 py-2.5 rounded-full hover:bg-white/25 transition"
            >
              {t("hero.cta2")}
            </a>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { Icon: Truck, T: t("trust.delivery"), S: t("trust.deliverySub") },
          { Icon: Shield, T: t("trust.secure"), S: t("trust.secureSub") },
          { Icon: Award, T: t("trust.quality"), S: t("trust.qualitySub") },
          { Icon: Tag, T: t("trust.prices"), S: t("trust.pricesSub") },
        ].map((b, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <b.Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{b.T}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{b.S}</p>
            </div>
          </div>
        ))}
      </section>

      {featured.length > 0 && !search && category === "all" && (
        <section id="promos" className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-5 h-5 text-amber-500" />
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {t("catalog.featured")}
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} onRequireLogin={onRequireLogin} />
            ))}
          </div>
        </section>
      )}

      <section id="catalog">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            {t("catalog.title")} ({filtered.length})
          </h2>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="bg-white dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="recent">{t("catalog.sort.recent")}</option>
            <option value="price-asc">{t("catalog.sort.priceAsc")}</option>
            <option value="price-desc">{t("catalog.sort.priceDesc")}</option>
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 -mx-1 px-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={
                "shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition border " +
                (category === c
                  ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400")
              }
            >
              {t(`category.${c}`)}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <SearchX className="w-12 h-12 mx-auto text-slate-400 mb-3" />
            <p className="text-slate-600 dark:text-slate-300 font-medium">{t("catalog.empty")}</p>
            <p className="text-sm text-slate-400">{t("catalog.emptyHint")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} onRequireLogin={onRequireLogin} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}


