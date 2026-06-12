import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { supabaseClient } from "../../lib/supabase";

interface Props {
  /** Le token/code extrait de l'URL par main.tsx */
  token: string;
  /** Format du token : "pkce" | "token_hash" | "access_token" */
  format?: string;
  /** Erreur pré-connue (lien expiré) */
  initialError?: string;
  onDone: () => void;
}

type Step = "verifying" | "form" | "success" | "error";

/**
 * Page de reset de mot de passe.
 *
 * Reçoit le `code` (ou `access_token`) depuis l'URL.
 * Étape 1 : échange le code contre une session (verifyOtp ou exchangeCodeForSession)
 * Étape 2 : affiche le formulaire "nouveau mot de passe"
 * Étape 3 : updateUser({ password }) puis signOut()
 *
 * L'utilisateur doit se reconnecter après — il n'est JAMAIS connecté automatiquement.
 */
export default function ResetPassword({ token, format = "pkce", initialError, onDone }: Props) {
  const { t } = useTranslation();

  const [step, setStep] = useState<Step>("verifying");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // ── Étape 1 : Vérification du token au montage ───────────────────────────
  useEffect(() => {
    // Erreur déjà connue (détectée par l'Edge Function)
    if (initialError) {
      setStep("error");
      setErrorMsg("Ce lien de réinitialisation est invalide ou a expiré. Veuillez en demander un nouveau.");
      return;
    }

    if (!token) {
      setStep("error");
      setErrorMsg("Lien invalide. Aucun token de réinitialisation trouvé.");
      return;
    }

    (async () => {
      setStep("verifying");

      if (format === "pkce") {
        // Format ?code=xxx&type=recovery — c'est le format actuel de Supabase
        const { error } = await supabaseClient.auth.exchangeCodeForSession(token);
        if (!error) { setStep("form"); return; }
        // Si exchangeCodeForSession échoue, essayer verifyOtp en fallback
        const { error: otpErr } = await supabaseClient.auth.verifyOtp({
          token_hash: token,
          type: "recovery",
        });
        if (!otpErr) { setStep("form"); return; }

      } else if (format === "access_token") {
        // Ancien format hash : #access_token=xxx
        const { error } = await supabaseClient.auth.setSession({
          access_token: token,
          refresh_token: "",
        });
        if (!error) { setStep("form"); return; }

      } else {
        // Format token_hash : ?token_hash=xxx
        const { error } = await supabaseClient.auth.verifyOtp({
          token_hash: token,
          type: "recovery",
        });
        if (!error) { setStep("form"); return; }
      }

      // Tout a échoué → lien expiré
      setStep("error");
      setErrorMsg("Ce lien est invalide ou a expiré (validité : 1 heure). Veuillez en demander un nouveau.");
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Étape 2 : Changement du mot de passe ────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 8) {
      setErrorMsg(t("forgotPassword.minLength"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(t("forgotPassword.mismatch"));
      return;
    }

    setLoading(true);
    const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
    setLoading(false);

    if (error) {
      setErrorMsg("Impossible de changer le mot de passe : " + error.message);
      return;
    }

    // ⚠️ Déconnecter immédiatement la session temporaire
    // L'utilisateur DOIT se reconnecter avec son nouveau mot de passe
    await supabaseClient.auth.signOut();
    setStep("success");
    setTimeout(onDone, 2500);
  };

  // ── Rendu ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-emerald-50 via-white to-amber-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
      <div className="w-full max-w-md">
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
              {step === "success"
                ? t("forgotPassword.updateSuccess")
                : t("forgotPassword.newPasswordTitle")}
            </h1>
          </div>

          {/* Vérification en cours */}
          {step === "verifying" && (
            <div className="text-center py-8">
              <Loader2 className="w-10 h-10 mx-auto animate-spin text-emerald-600 mb-3" />
              <p className="text-slate-600 dark:text-slate-300 text-sm">
                Vérification du lien en cours...
              </p>
            </div>
          )}

          {/* Erreur lien invalide */}
          {step === "error" && (
            <div className="text-center py-4">
              <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-3" />
              <p className="font-bold text-slate-900 dark:text-white mb-2">
                Lien invalide ou expiré
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                {errorMsg}
              </p>
              <button
                onClick={onDone}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm"
              >
                Demander un nouveau lien
              </button>
            </div>
          )}

          {/* Succès */}
          {step === "success" && (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600 mb-3" />
              <p className="font-bold text-slate-900 dark:text-white">
                {t("forgotPassword.updateSuccess")}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                {t("forgotPassword.redirecting")}
              </p>
            </div>
          )}

          {/* Formulaire nouveau mot de passe */}
          {step === "form" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-3 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t("forgotPassword.newPasswordSub")}
              </p>

              {/* Nouveau mot de passe */}
              <div>
                <label htmlFor="new-pwd" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("forgotPassword.newPassword")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="new-pwd"
                    type={showPwd ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Au moins 8 caractères"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <PasswordStrength password={newPassword} />
              </div>

              {/* Confirmation */}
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
                    placeholder="Répétez le nouveau mot de passe"
                    className={
                      "w-full pl-10 pr-4 py-3 rounded-xl border dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 text-sm " +
                      (confirmPassword && confirmPassword !== newPassword
                        ? "border-red-400 focus:ring-red-500"
                        : "border-slate-300 dark:border-slate-700 focus:ring-emerald-500")
                    }
                  />
                </div>
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-xs text-red-600 mt-1">{t("forgotPassword.mismatch")}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || (!!confirmPassword && confirmPassword !== newPassword)}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? "Modification en cours..." : t("forgotPassword.updateBtn")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-emerald-500"];
  return (
    <div className="mt-1.5 flex gap-1">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={
            "flex-1 h-1 rounded-full transition-colors " +
            (score > i ? colors[score - 1] : "bg-slate-200 dark:bg-slate-700")
          }
        />
      ))}
    </div>
  );
}
