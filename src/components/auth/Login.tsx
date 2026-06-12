import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Mail, Lock, User as UserIcon, AlertCircle, CheckCircle2,
  ArrowLeft, Store, ShoppingBag, Phone, Building2, Info,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useStore } from "../../data/store";
import type { UserRole } from "../../data/types";

interface Props {
  onBack: () => void;
  onSuccess: () => void;
  onForgotPassword?: () => void;
}

export default function Login({ onBack, onSuccess, onForgotPassword }: Props) {
  const { t } = useTranslation();
  const setUser = useStore((s) => s.setCurrentUser);
  const settings = useStore((s) => s.settings);
  const addNotification = useStore((s) => s.addNotification);
  const sendEmail = useStore((s) => s.sendEmail);
  const refreshUsers = useStore((s) => s.refreshUsers);

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<UserRole>("client");
  const [form, setForm] = useState({
    email: "",
    password: "",
    fullName: "",
    shopName: "",
    phone: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const translateError = (code: string, raw?: string) => {
    switch (code) {
      case "wrong_creds":               return t("auth.wrongCreds");
      case "email_used":                return t("auth.emailUsed");
      case "email_not_confirmed":       return "Votre email n'est pas encore confirmé. Vérifiez votre boîte mail ou désactivez la confirmation dans Supabase → Auth → Email → 'Confirm email' → OFF.";
      case "seller_pending":            return t("auth.sellerPending");
      case "seller_rejected":           return t("auth.sellerRejected");
      case "rate_limit":
        return "Trop de tentatives d'inscription. Attendez quelques minutes ou désactivez la confirmation email dans Supabase Dashboard → Auth → Providers → Email → 'Confirm email' → OFF.";
      case "email_confirmation_required":
        return "La confirmation d'email est activée dans Supabase. Désactivez-la dans Dashboard → Auth → Providers → Email → 'Confirm email' → OFF.";
      case "profile_creation_failed":
        return `Votre compte a été créé mais le profil n'a pas pu être enregistré. Contactez le support. (${raw ?? ""})`;
      case "signup_error":
        return `Erreur d'inscription${raw ? ` : ${raw}` : ""}. Vérifiez que la table "profiles" existe dans Supabase.`;
      default:
        return raw ?? code;
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: form.email, password: form.password,
        });
        if (error) {
          setError(translateError(error.code));
          return;
        }
        if (data?.user) {
          setUser(data.user);
          setSuccess(t("auth.success"));
          setTimeout(onSuccess, 400);
        }
      } else {
        if (form.password.length < 6) {
          setError(t("auth.minPassword"));
          return;
        }
        if (role === "seller" && !form.shopName.trim()) {
          setError(t("auth.shopName"));
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          fullName: form.fullName,
          role,
          shopName: form.shopName,
          phone: form.phone,
        });
        if (error) {
          const raw = (error as { code: string; raw?: string }).raw;
          setError(translateError(error.code, raw));
          return;
        }
        if (data?.user) {
          refreshUsers();
          if (role === "seller") {
            // Notification admin + email
            addNotification({
              type: "seller_request",
              title: "Nouvelle demande vendeur",
              message: `${form.fullName} (${form.shopName}) demande l'activation de son espace vendeur.`,
              relatedId: data.user.id,
            });
            sendEmail({
              to: settings.adminEmail,
              subject: "[KamerShop] Nouvelle demande vendeur a valider",
              body: `Bonjour Administrateur,\n\nUne nouvelle demande de compte vendeur vient d'etre soumise sur KamerShop :\n\n- Nom : ${form.fullName}\n- Email : ${form.email}\n- Telephone : ${form.phone || "(non renseigne)"}\n- Boutique : ${form.shopName}\n- Date : ${new Date().toLocaleString("fr-FR")}\n\nMerci de vous connecter a votre tableau de bord pour examiner et approuver cette demande.\n\nL'application KamerShop`,
              link: `${window.location.origin}/#admin/sellers/${data.user.id}`,
            });
            setSuccess(t("auth.sellerSignupSuccess"));
            // Vendeur n'est PAS auto-loggé : on revient en mode login
            setTimeout(() => {
              setMode("login");
              setSuccess(null);
              setForm({ ...form, password: "" });
            }, 2500);
          } else {
            // Client connecté directement → email de bienvenue
            setUser(data.user);
            sendEmail({
              to: form.email,
              subject: "Bienvenue sur KamerShop !",
              body: `Bonjour ${form.fullName},\n\nVotre compte client a été créé avec succès sur KamerShop.\n\nVous pouvez maintenant parcourir le catalogue, ajouter des produits à vos favoris et passer commande en toute sécurité grâce à notre protection de paiement.\n\nBienvenue dans la famille KamerShop,\nL'équipe KamerShop`,
            });
            setSuccess(t("auth.signupSuccess"));
            setTimeout(onSuccess, 400);
          }
        }
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-emerald-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      <div className="w-full max-w-md">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 mb-4 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("nav.backToShop")}
        </button>

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-14 h-14 mx-auto rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-500 to-amber-500 mb-3">
              <img
                src="/logo.png"
                alt="KamerShop"
                className="w-full h-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {mode === "login" ? t("auth.welcome") : t("auth.createAccount")}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {mode === "login" ? t("auth.welcomeSub") : t("auth.createSub")}
            </p>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-3 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-lg p-3 text-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" && (
              <>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    {t("auth.accountType")}
                  </label>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <RoleCard
                      Icon={ShoppingBag}
                      title={t("auth.client")}
                      desc={t("auth.clientDesc")}
                      active={role === "client"}
                      onClick={() => setRole("client")}
                    />
                    <RoleCard
                      Icon={Store}
                      title={t("auth.seller")}
                      desc={t("auth.sellerDesc")}
                      active={role === "seller"}
                      onClick={() => setRole("seller")}
                    />
                  </div>
                </div>

                {role === "seller" && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-lg p-3 text-xs flex items-start gap-2">
                    <Info className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{t("auth.sellerNotice")}</span>
                  </div>
                )}

                <FieldIcon Icon={UserIcon} type="text" required value={form.fullName}
                  onChange={(v) => setForm({ ...form, fullName: v })} placeholder={t("auth.fullName")} />

                {role === "seller" && (
                  <>
                    <FieldIcon Icon={Building2} type="text" required value={form.shopName}
                      onChange={(v) => setForm({ ...form, shopName: v })} placeholder={t("auth.shopName")} />
                    <FieldIcon Icon={Phone} type="tel" value={form.phone}
                      onChange={(v) => setForm({ ...form, phone: v })} placeholder={t("auth.phone")} />
                  </>
                )}
              </>
            )}

            <FieldIcon Icon={Mail} type="email" required value={form.email}
              onChange={(v) => setForm({ ...form, email: v })} placeholder={t("auth.email")} />
            <FieldIcon Icon={Lock} type="password" required value={form.password}
              onChange={(v) => setForm({ ...form, password: v })} placeholder={t("auth.password")} />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition"
            >
              {loading ? t("auth.wait") : mode === "login" ? t("auth.login") : t("auth.signup")}
            </button>
          </form>

          <div className="text-center mt-5 text-sm text-slate-600 dark:text-slate-400 space-y-2">
            {mode === "login" ? (
              <>
                <p>
                  {t("auth.noAccount")}{" "}
                  <button
                    onClick={() => { setMode("signup"); setError(null); setSuccess(null); }}
                    className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline"
                  >
                    {t("auth.signupBtn")}
                  </button>
                </p>
                {/* Lien mot de passe oublié */}
                {onForgotPassword && (
                  <p>
                    <button
                      onClick={onForgotPassword}
                      className="text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline"
                    >
                      {t("forgotPassword.title")} ?
                    </button>
                  </p>
                )}
              </>
            ) : (
              <p>
                {t("auth.haveAccount")}{" "}
                <button
                  onClick={() => { setMode("login"); setError(null); setSuccess(null); }}
                  className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline"
                >
                  {t("auth.loginBtn")}
                </button>
              </p>
            )}
          </div>


        </div>
      </div>
    </div>
  );
}

function RoleCard({
  Icon, title, desc, active, onClick,
}: { Icon: any; title: string; desc: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "p-3 rounded-xl border-2 text-left transition " +
        (active
          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
          : "border-slate-200 dark:border-slate-700 hover:border-slate-300")
      }
    >
      <Icon className={"w-5 h-5 mb-1 " + (active ? "text-emerald-600" : "text-slate-400")} />
      <p className="font-bold text-sm text-slate-900 dark:text-white">{title}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>
    </button>
  );
}

function FieldIcon({
  Icon, type, value, onChange, placeholder, required,
}: { Icon: any; type: string; value: string; onChange: (v: string) => void; placeholder: string; required?: boolean }) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
      />
    </div>
  );
}
