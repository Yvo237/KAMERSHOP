import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Search, ChevronDown, ChevronUp, HelpCircle, MessageCircle,
  ShoppingBag, Truck, CreditCard, RotateCcw, User, Store, Tag, ShieldCheck,
} from "lucide-react";
import { FAQ, type FaqCategory } from "../../data/faq";
import { useStore } from "../../data/store";

const CATEGORY_ICONS: Record<FaqCategory, any> = {
  trust: ShieldCheck,
  orders: ShoppingBag,
  delivery: Truck,
  payment: CreditCard,
  returns: RotateCcw,
  account: User,
  sellers: Store,
};

// L'ordre des catégories est volontaire : "trust" en premier pour rassurer
const CATEGORIES: ("all" | FaqCategory)[] = [
  "all", "trust", "orders", "delivery", "payment", "returns", "account", "sellers",
];

interface Props {
  onBack: () => void;
}

export default function FaqPage({ onBack: _onBack }: Props) {
  const { t, i18n } = useTranslation();
  const settings = useStore((s) => s.settings);
  const lang = (i18n.language === "en" ? "en" : "fr") as "fr" | "en";

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | FaqCategory>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let l = FAQ;
    if (category !== "all") l = l.filter((q) => q.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      l = l.filter(
        (item) =>
          item.question[lang].toLowerCase().includes(q) ||
          item.answer[lang].toLowerCase().includes(q)
      );
    }
    return l;
  }, [category, search, lang]);

  const whatsappLink = () => {
    const msg = encodeURIComponent(
      lang === "fr"
        ? "Bonjour, j'ai une question concernant KamerShop."
        : "Hello, I have a question about KamerShop."
    );
    return `https://wa.me/${settings.whatsappNumber}?text=${msg}`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="inline-flex w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 items-center justify-center mb-4">
          <HelpCircle className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          {t("faq.title")}
        </h1>
        <p className="text-slate-600 dark:text-slate-300 mt-2">{t("faq.subtitle")}</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("faq.searchPlaceholder")}
          className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-6">
        {CATEGORIES.map((c) => {
          const Icon = c === "all" ? Tag : CATEGORY_ICONS[c];
          return (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={
                "shrink-0 px-3.5 py-2 rounded-full text-sm font-semibold transition border flex items-center gap-1.5 " +
                (category === c
                  ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400")
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {t(`faq.categories.${c}`)}
            </button>
          );
        })}
      </div>

      {/* Accordion */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <Search className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
          <p className="text-slate-600 dark:text-slate-300 font-medium">{t("faq.noResults")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => {
            const open = openId === item.id;
            const Icon = CATEGORY_ICONS[item.category];
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
              >
                <button
                  onClick={() => setOpenId(open ? null : item.id)}
                  className="w-full p-4 flex items-center gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="flex-1 font-semibold text-slate-900 dark:text-white">
                    {item.question[lang]}
                  </span>
                  {open ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>
                {open && (
                  <div className="px-4 pb-4 pl-16 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.answer[lang]}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CTA contact */}
      <div className="mt-10 bg-gradient-to-br from-emerald-600 to-emerald-500 text-white rounded-2xl p-6 sm:p-8 text-center">
        <MessageCircle className="w-10 h-10 mx-auto mb-3 opacity-90" />
        <h3 className="text-xl font-black">{t("faq.contactCta")}</h3>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 mt-4 bg-white text-emerald-700 font-bold px-5 py-2.5 rounded-full hover:bg-emerald-50"
        >
          <MessageCircle className="w-4 h-4" /> {t("faq.contactBtn")}
        </a>
      </div>
    </div>
  );
}
