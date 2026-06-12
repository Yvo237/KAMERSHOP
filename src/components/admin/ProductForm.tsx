import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { X, ChevronDown, ChevronUp } from "lucide-react";
import type { Category, Product } from "../../data/types";
import { useStore } from "../../data/store";
import { PRODUCT_ICONS, ProductIcon } from "../../utils/productIcon";
import ImageUploader from "../ui/ImageUploader";

interface Props {
  product?: Product | null;
  onClose: () => void;
  /** Si défini, le produit créé sera attaché à ce vendeur */
  sellerId?: string;
  sellerName?: string;
}

const CATEGORIES: Category[] = [
  "electronics", "fashion", "home", "beauty", "food", "sport", "kids",
];

export default function ProductForm({ product, onClose, sellerId, sellerName }: Props) {
  const { t } = useTranslation();
  const addProduct = useStore((s) => s.addProduct);
  const updateProduct = useStore((s) => s.updateProduct);

  const [form, setForm] = useState({
    name: product?.name || "",
    description: product?.description || "",
    price: product?.price?.toString() || "",
    oldPrice: product?.oldPrice?.toString() || "",
    category: product?.category || ("electronics" as Category),
    image: product?.image || "Package",
    images: product?.images || [],
    stock: product?.stock?.toString() || "0",
    featured: product?.featured || false,
  });

  const [showIcons, setShowIcons] = useState(form.images.length === 0);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      price: parseInt(form.price) || 0,
      oldPrice: form.oldPrice ? parseInt(form.oldPrice) : undefined,
      category: form.category,
      image: form.image,
      images: form.images.length > 0 ? form.images : undefined,
      stock: parseInt(form.stock) || 0,
      featured: form.featured,
      sellerId: sellerId || product?.sellerId,
      sellerName: sellerName || product?.sellerName,
    };
    if (product) updateProduct(product.id, payload);
    else addProduct(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <header className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-black text-lg text-slate-900 dark:text-white">
            {product ? t("product.edit") : t("product.new")}
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={submit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* IMAGES */}
          <div>
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t("uploader.images")}
            </label>
            <p className="text-xs text-slate-500 mt-0.5 mb-2">{t("uploader.imagesHint")}</p>
            <ImageUploader
              value={form.images}
              onChange={(images) => setForm({ ...form, images })}
              maxImages={5}
              maxSizeMB={5}
            />
          </div>

          {/* Choix d'icône (fallback) - replié si des images sont présentes */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setShowIcons((o) => !o)}
              className="w-full flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              <span className="flex items-center gap-2">
                <ProductIcon name={form.image} className="w-4 h-4 text-emerald-600" />
                {t("uploader.orIcon")}
              </span>
              {showIcons ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showIcons && (
              <div className="mt-2 grid grid-cols-7 gap-1.5">
                {PRODUCT_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setForm({ ...form, image: ic })}
                    className={
                      "h-9 rounded flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition " +
                      (form.image === ic ? "bg-emerald-100 dark:bg-emerald-900/40 ring-2 ring-emerald-500" : "")
                    }
                  >
                    <ProductIcon name={ic} className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <Field label={t("product.name") + " *"} required value={form.name} onChange={(v) => setForm({ ...form, name: v })} />

          <div>
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("product.description")}</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t("product.price") + " *"} type="number" required value={form.price} onChange={(v) => setForm({ ...form, price: v })} />
            <Field label={t("product.oldPrice")} type="number" value={form.oldPrice} onChange={(v) => setForm({ ...form, oldPrice: v })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("product.category")} *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}
              </select>
            </div>
            <Field label={t("product.stock") + " *"} type="number" required value={form.stock} onChange={(v) => setForm({ ...form, stock: v })} />
          </div>

          {/* "Featured" reservé à l'admin */}
          {!sellerId && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox" checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("product.featured")}</span>
            </label>
          )}
        </form>

        <footer className="border-t border-slate-200 dark:border-slate-800 p-4 flex gap-2 bg-slate-50 dark:bg-slate-800">
          <button type="button" onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200">
            {t("product.cancel")}
          </button>
          <button onClick={submit}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
            {product ? t("product.save") : t("product.create")}
          </button>
        </footer>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, required, type = "text",
}: { label: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string }) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
      />
    </div>
  );
}
