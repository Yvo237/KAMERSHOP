import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Save, Download, Upload, RotateCcw, AlertTriangle, CheckCircle2,
} from "lucide-react";
import { useStore } from "../../data/store";

export default function AdminSettings() {
  const { t } = useTranslation();
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const products = useStore((s) => s.products);
  const orders = useStore((s) => s.orders);
  const resetData = useStore((s) => s.resetData);
  const importData = useStore((s) => s.importData);

  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = () => {
    updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const exportData = () => {
    const data = { products, orders, settings: form };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kamershop-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        importData(data);
        alert("Import OK");
      } catch {
        alert("Invalid file");
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (confirm(t("admin.resetConfirm"))) {
      resetData();
      setForm({
        shopName: "KamerShop",
        whatsappNumber: "237690000000",
        currency: "FCFA",
        freeShippingThreshold: 50000,
        defaultShipping: 2000,
        perSellerShipping: 1500,
        expeditionShipping: 3500,
        perSellerExpedition: 2500,
        commissionRate: 0.08,
        adminEmail: "yvovami@gmail.com",
      });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.settingsTitle")}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.settingsSub")}</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <h2 className="font-black text-slate-900 dark:text-white">{t("admin.general")}</h2>

        <Field label={t("admin.shopName")} value={form.shopName}
          onChange={(v) => setForm({ ...form, shopName: v })} />

        <div>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("admin.whatsapp")}</label>
          <input
            value={form.whatsappNumber}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value.replace(/\D/g, "") })}
            placeholder="237690000000"
            className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <p className="text-xs text-slate-500 mt-1">{t("admin.whatsappHint")}</p>
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("admin.adminEmail")}</label>
          <input
            type="email"
            value={form.adminEmail}
            onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
            placeholder="admin@kamershop.cm"
            className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <p className="text-xs text-slate-500 mt-1">{t("admin.adminEmailHint")}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("admin.shippingFee")} type="number" value={form.defaultShipping.toString()}
            onChange={(v) => setForm({ ...form, defaultShipping: parseInt(v) || 0 })} />
          <Field label={t("admin.freeThreshold")} type="number" value={form.freeShippingThreshold.toString()}
            onChange={(v) => setForm({ ...form, freeShippingThreshold: parseInt(v) || 0 })} />
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <Field
              label={t("admin.perSellerShipping")}
              type="number"
              value={form.perSellerShipping.toString()}
              onChange={(v) => setForm({ ...form, perSellerShipping: parseInt(v) || 0 })}
            />
            <p className="text-xs text-slate-500 mt-1">{t("admin.perSellerShippingHint")}</p>
          </div>
          <div>
            <Field
              label={t("admin.commissionRate")}
              type="number"
              value={(form.commissionRate * 100).toString()}
              onChange={(v) => setForm({ ...form, commissionRate: (parseFloat(v) || 0) / 100 })}
            />
            <p className="text-xs text-slate-500 mt-1">{t("admin.commissionRateHint")}</p>
          </div>
        </div>

        {/* Frais d'expédition (autres villes) */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-2">
            {t("admin.expeditionSection")}
          </h3>
          <p className="text-xs text-slate-500 mb-3">{t("admin.expeditionSectionHint")}</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Field
                label={t("admin.expeditionShipping")}
                type="number"
                value={form.expeditionShipping.toString()}
                onChange={(v) => setForm({ ...form, expeditionShipping: parseInt(v) || 0 })}
              />
              <p className="text-xs text-slate-500 mt-1">{t("admin.expeditionShippingHint")}</p>
            </div>
            <div>
              <Field
                label={t("admin.perSellerExpedition")}
                type="number"
                value={form.perSellerExpedition.toString()}
                onChange={(v) => setForm({ ...form, perSellerExpedition: parseInt(v) || 0 })}
              />
              <p className="text-xs text-slate-500 mt-1">{t("admin.perSellerExpeditionHint")}</p>
            </div>
          </div>
        </div>

        <button
          onClick={save}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm"
        >
          {saved ? (
            <><CheckCircle2 className="w-4 h-4" /> {t("admin.saved")}</>
          ) : (
            <><Save className="w-4 h-4" /> {t("admin.save")}</>
          )}
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-black text-slate-900 dark:text-white">{t("admin.dataManagement")}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.dataHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportData}
            className="bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" /> {t("admin.exportJson")}
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm"
          >
            <Upload className="w-4 h-4" /> {t("admin.importJson")}
          </button>
          <input ref={fileRef} type="file" accept=".json" onChange={onImport} className="hidden" />
        </div>
      </div>

      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-5">
        <h2 className="font-black text-red-900 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {t("admin.dangerZone")}
        </h2>
        <p className="text-sm text-red-700 dark:text-red-400 mt-1 mb-3">{t("admin.dangerHint")}</p>
        <button
          onClick={handleReset}
          className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm"
        >
          <RotateCcw className="w-4 h-4" /> {t("admin.reset")}
        </button>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text",
}: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
      />
    </div>
  );
}
