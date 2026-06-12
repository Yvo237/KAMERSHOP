import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search, Pencil, Trash2, Star } from "lucide-react";
import { formatPrice, useStore } from "../../data/store";
import type { Category, Product } from "../../data/types";
import ProductForm from "./ProductForm";
import ProductImage from "../ui/ProductImage";

const CATEGORIES: ("all" | Category)[] = [
  "all", "electronics", "fashion", "home", "beauty", "food", "sport", "kids",
];

export default function ProductList() {
  const { t } = useTranslation();
  const products = useStore((s) => s.products);
  const removeProduct = useStore((s) => s.removeProduct);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | Category>("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(() => {
    let l = products;
    if (category !== "all") l = l.filter((p) => p.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      l = l.filter((p) => p.name.toLowerCase().includes(q));
    }
    return l;
  }, [products, category, search]);

  const handleDelete = (p: Product) => {
    if (confirm(t("product.deleteConfirm", { name: p.name }))) removeProduct(p.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.productsTitle")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.productsCount", { n: products.length })}</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> {t("admin.newProduct")}
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin.searchProducts")}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "all" | Category)}
            className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2 px-3">{t("product.name")}</th>
                <th className="py-2 px-3 hidden md:table-cell">{t("product.category")}</th>
                <th className="py-2 px-3">{t("product.price")}</th>
                <th className="py-2 px-3">{t("product.stock")}</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                        <ProductImage product={p} iconClassName="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1">
                          {p.name}
                          {p.featured && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                        </p>
                        <p className="text-xs text-slate-500 truncate md:hidden">{t(`category.${p.category}`)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 hidden md:table-cell">
                    <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold px-2 py-1 rounded">
                      {t(`category.${p.category}`)}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{formatPrice(p.price)}</td>
                  <td className="py-3 px-3">
                    <span className={
                      "font-semibold " +
                      (p.stock === 0 ? "text-red-600" : p.stock <= 5 ? "text-amber-600" : "text-emerald-700 dark:text-emerald-400")
                    }>
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => { setEditing(p); setShowForm(true); }}
                        className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p)}
                        className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    {t("catalog.empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <ProductForm
          product={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
