import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Lock, Eye, EyeOff } from "lucide-react";
import { supabase, supabaseClient } from "../../lib/supabase";

interface Props {
  onBack: () => void;
  /** Appelé après reset réussi — App.tsx nettoie la session temporaire */
  onRecoveryComplete?: () => void;
  /**
   * true = l'utilisateur vient du lien email (tokens dans sessionStorage).
   * Le composant affiche directement le formulaire "nouveau mot de passe"
   * et utilise le token stocké pour s'authentifier momentanément.
   */
  isRecoveryMode?: boolean;
  mode?: "request" | "reset";
}

export default function ForgotPassword({
  onBack,
  onRecoveryComplete,
  isRecoveryMode = false,
  mode: initialMode = "request",
}: Props) {
  const { t } = useTranslation();

  // Si isRecoveryMode = true, on passe directement en mode "reset"
  const [mode, setMode] = useState<"request" | "reset">(
    isRecoveryMode ? "reset" : initialMode,
  );

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Écouter le changement d'état Supabase au cas où le token arriverait
  // pendant que le composant est déjà monté
  useEffect(() => {
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
      (event) => {
        if (event === "PASSWORD_RECOVERY") {
          setMode("reset");
          setError(null);
        }
      },
    );
    return () => { subscription.unsubscribe(); };
  }, []);

  // ── Mode REQUEST : envoyer le lien par email ─────────────────────────────
  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError(null);

    // redirectTo = URL de base de l'app (sans hash ni paramètre).
    // Supabase y ajoutera automatiquement #access_token=...&type=recovery
    const { error: err } = await supabase.auth.sendPasswordResetEmail(
      email.trim().toLowerCase(),
    );

    setLoading(false);
    if (err) {
      // Cas courants : email inexistant (Supabase ne révèle pas si l'email existe, par sécurité)
      // On affiche toujours le message de succès pour éviter l'énumération d'emails
      setSuccess(true);
    } else {
      setSuccess(true);
    }
  };

  // ── Mode RESET : définir le nouveau mot de passe ─────────────────────────
  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError(t("forgotPassword.minLength"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("forgotPassword.mismatch"));
      return;
    }

    setLoading(true);

    // Récupérer les tokens stockés par main.tsx avant que Supabase ne les parse
    const accessToken = sessionStorage.getItem("kamershop_recovery_access_token");
    const refreshToken = sessionStorage.getItem("kamershop_recovery_refresh_token") ?? "";

    if (!accessToken) {
      setError("Lien de réinitialisation invalide ou expiré. Veuillez redemander un lien.");
      setLoading(false);
      return;
    }

    // Établir la session temporaire avec les tokens du lien email
    // (Supabase ne l'a pas fait automatiquement car on a nettoyé l'URL dans main.tsx)
    const { error: sessionErr } = await supabaseClient.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (sessionErr) {
      setError("Lien expiré. Veuillez redemander un nouveau lien de réinitialisation.");
      setLoading(false);
      return;
    }

    // Maintenant on peut changer le mot de passe
    const { error: updateErr } = await supabaseClient.auth.updateUser({
      password: newPassword,
    });

    setLoading(false);

    if (updateErr) {
      setError(t("forgotPassword.updateError") + " — " + updateErr.message);
    } else {
      setSuccess(true);
      // Notifier App.tsx → nettoie les tokens et déconnecte la session temporaire
      onRecoveryComplete?.();
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-emerald-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      <div className="w-full max-w-md">
        {/* Retour */}
        {mode === "request" && (
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 mb-4 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("forgotPassword.backToLogin")}
          </button>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          {/* Logo */}
          <div className="text-center mb-6">
            <div className="w-14 h-14 mx-auto rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-500 to-amber-500 mb-4">
              <img
                src="/logo.png"
                alt="KamerShop"
                className="w-full h-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {mode === "reset"
                ? t("forgotPassword.newPasswordTitle")
                : t("forgotPassword.title")}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {mode === "reset"
                ? t("forgotPassword.newPasswordSub")
                : t("forgotPassword.subtitle")}
            </p>
          </div>

          {/* Erreur */}
          {error && (
            <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-3 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* ── Succès ── */}
          {success ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600 dark:text-emerald-400 mb-3" />
              <p className="font-bold text-slate-900 dark:text-white text-lg">
                {mode === "reset"
                  ? t("forgotPassword.updateSuccess")
                  : t("forgotPassword.emailSent")}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                {mode === "reset"
                  ? t("forgotPassword.redirecting")
                  : t("forgotPassword.checkInbox")}
              </p>
              {mode === "request" && (
                <button
                  onClick={onBack}
                  className="mt-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm"
                >
                  {t("forgotPassword.backToLogin")}
                </button>
              )}
            </div>
          ) : mode === "reset" ? (
            /* ── Formulaire nouveau mot de passe ── */
            <form onSubmit={handleSetNewPassword} className="space-y-4">
              <div>
                <label htmlFor="new-pwd" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("forgotPassword.newPassword")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="new-pwd"
                    type={showNew ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("forgotPassword.newPasswordPlaceholder")}
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {newPassword.length > 0 && <PasswordStrength password={newPassword} />}
              </div>

              <div>
                <label htmlFor="confirm-pwd" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("forgotPassword.confirmPassword")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="confirm-pwd"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("forgotPassword.confirmPasswordPlaceholder")}
                    className={
                      "w-full pl-10 pr-4 py-3 rounded-xl border dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 text-sm " +
                      (confirmPassword && confirmPassword !== newPassword
                        ? "border-red-400 focus:ring-red-500"
                        : "border-slate-300 dark:border-slate-700 focus:ring-emerald-500")
                    }
                  />
                </div>
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {t("forgotPassword.mismatch")}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || (!!confirmPassword && confirmPassword !== newPassword)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition"
              >
                {loading ? t("auth.wait") : t("forgotPassword.updateBtn")}
              </button>
            </form>
          ) : (
            /* ── Formulaire demande de reset ── */
            <form onSubmit={handleSendReset} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("forgotPassword.emailLabel")} *
                </label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t("forgotPassword.emailHint")}
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition"
              >
                {loading ? t("auth.wait") : t("forgotPassword.sendBtn")}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full text-sm text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 font-medium py-2"
              >
                {t("forgotPassword.backToLogin")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/** Indicateur de force du mot de passe */
function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-emerald-500"];
  const labels = [
    t("forgotPassword.strength.weak"),
    t("forgotPassword.strength.fair"),
    t("forgotPassword.strength.good"),
    t("forgotPassword.strength.strong"),
  ];
  const hints = [
    !checks[0] && t("forgotPassword.strength.minChars"),
    !checks[1] && t("forgotPassword.strength.uppercase"),
    !checks[2] && t("forgotPassword.strength.number"),
    !checks[3] && t("forgotPassword.strength.special"),
  ].filter(Boolean);

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={
              "flex-1 h-1.5 rounded-full transition-colors " +
              (score > i ? colors[score - 1] : "bg-slate-200 dark:bg-slate-700")
            }
          />
        ))}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        {score > 0 && <strong>{labels[score - 1]}</strong>}
        {score > 0 && hints.length > 0 && " — "}
        {hints.join(", ")}
      </p>
    </div>
  );
}
