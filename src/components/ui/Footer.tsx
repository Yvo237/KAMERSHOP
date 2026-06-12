import { useTranslation } from "react-i18next";
import {
  Shield, Truck, CreditCard, Phone, Mail, MapPin,
  Send, AtSign, Camera, Briefcase,
} from "lucide-react";
import { useStore } from "../../data/store";
import type { Page } from "../../App";

interface FooterProps {
  onNavigate: (p: Page) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const { t } = useTranslation();
  const settings = useStore((s) => s.settings);

  const goto = (p: Page) => (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-slate-900 dark:bg-black text-slate-300 mt-16">
      <div className="bg-slate-800 dark:bg-slate-950 border-b border-slate-700 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { Icon: Truck, t: t("footer.deliveryT"), s: t("footer.deliverySub") },
            { Icon: Shield, t: t("footer.secureT"), s: t("footer.secureSub") },
            { Icon: CreditCard, t: t("footer.mmT"), s: t("footer.mmSub") },
            { Icon: Phone, t: t("footer.support"), s: "+237 690 00 00 00" },
          ].map((g, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0">
                <g.Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{g.t}</p>
                <p className="text-xs text-slate-400">{g.s}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-500 to-amber-500 shrink-0">
              <img
                src="/logo.png"
                alt="KamerShop"
                className="w-full h-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            </div>
            <span className="font-black text-lg text-white">{settings.shopName}</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {t("footer.description")}
          </p>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3">{t("footer.navigation")}</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="#" onClick={goto("shop")} className="hover:text-emerald-400">{t("footer.home")}</a></li>
            <li><a href="#" onClick={goto("shop")} className="hover:text-emerald-400">{t("footer.catalog")}</a></li>
            <li><a href="#" onClick={goto("shop")} className="hover:text-emerald-400">{t("footer.promos")}</a></li>
            <li><a href="#" onClick={goto("my-orders")} className="hover:text-emerald-400">{t("footer.myOrders")}</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3">{t("footer.help")}</h4>
          <ul className="space-y-2 text-sm">
            <li><a href="#" onClick={goto("faq")} className="hover:text-emerald-400">{t("footer.deliveryT")}</a></li>
            <li><a href="#" onClick={goto("faq")} className="hover:text-emerald-400">{t("footer.returns")}</a></li>
            <li><a href="#" onClick={goto("faq")} className="hover:text-emerald-400">{t("footer.faq")}</a></li>
            <li><a href="#" onClick={goto("terms")} className="hover:text-emerald-400">{t("footer.terms")}</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white mb-3">{t("footer.contact")}</h4>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
              <span>Akwa, Douala, Cameroun</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-400" />
              <span>+{settings.whatsappNumber}</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-400" />
              <span>contact@kamershop.cm</span>
            </li>
          </ul>
          <div className="flex gap-2 mt-4">
            {[Send, AtSign, Camera, Briefcase].map((Icon, i) => (
              <a
                key={i}
                href="#"
                className="w-9 h-9 rounded-full bg-slate-800 dark:bg-slate-900 hover:bg-emerald-600 flex items-center justify-center transition"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 dark:border-slate-900 py-5 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} {settings.shopName} - {t("footer.rights")}
      </div>
    </footer>
  );
}
