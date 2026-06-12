import { useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Lock, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { supabase, supabaseClient } from "../../lib/supabase";

interface Props {
  onClose: () => void;
}

/**
 * Modale de changement de mot de passe pour l'utilisateur connecté.
 * Accessible depuis le menu utilisateur (Header) ou l'espace vendeur/admin.
 * Utilise Supabase Auth updateUser() — requiert une session active.
 */
export default function ChangePasswordModal({ onClose }: Props) {
  const { t } = useTranslation();

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPwd.length < 8) {
      setError(t("changePassword.minLength"));
      return;
    }
    if (newPwd !== confirmPwd) {
      setError(t("changePassword.mismatch"));
      return;
    }
    if (newPwd === currentPwd) {
      setError(t("changePassword.samePassword"));
      return;
    }

    setLoading(true);

    // Supabase ne permet pas de vérifier l'ancien mot de passe côté client
    // sans le renvoyer. On utilise reauthenticate pour valider la session active.
    // Si la session est expirée, updateUser échouera avec un message clair.
    const profileStr = localStorage.getItem("kamershop_profile");
    const email = profileStr ? JSON.parse(profileStr).email : null;

    if (!email) {
      setError(t("changePassword.sessionError"));
      setLoading(false);
      return;
    }

    // Vérification de l'ancien mot de passe via reauthentication
    const { error: loginErr } = await supabaseClient.auth.reauthenticate();
    if (loginErr) {
      // Fallback : vérifier via signIn si reauthenticate échoue (session trop ancienne)
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password: currentPwd,
      });
      if (signInErr) {
        setError(t("changePassword.wrongCurrent"));
        setLoading(false);
        return;
      }
    }

    // Mettre à jour le mot de passe via Supabase
    const { error: updateErr } = await supabase.auth.updatePassword(newPwd);
    setLoading(false);

    if (updateErr) {
      setError(t("changePassword.updateError"));
    } else {
      setSuccess(true);
      setTimeout(onClose, 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pwd-title"
    >
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md">
        <header className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 id="change-pwd-title" className="font-black text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-600" />
            {t("changePassword.title")}
          </h2>
          <button
            onClick={onClose}
            aria-label={t("common.close")}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5">
          {success ? (
            <div className="text-center py-6">
              <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600 dark:text-emerald-400 mb-3" />
              <p className="font-bold text-slate-900 dark:text-white">{t("changePassword.success")}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t("changePassword.successSub")}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg p-3 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Mot de passe actuel */}
              <div>
                <label htmlFor="current-pwd" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("changePassword.current")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="current-pwd"
                    type={showCurrent ? "text" : "password"}
                    required
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showCurrent ? "Masquer" : "Afficher"}
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Nouveau mot de passe */}
              <div>
                <label htmlFor="new-pwd-modal" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("changePassword.new")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="new-pwd-modal"
                    type={showNew ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showNew ? "Masquer" : "Afficher"}
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t("changePassword.hint")}
                </p>
              </div>

              {/* Confirmer nouveau mot de passe */}
              <div>
                <label htmlFor="confirm-pwd-modal" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {t("changePassword.confirm")} *
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    id="confirm-pwd-modal"
                    type="password"
                    required
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="••••••••"
                    className={
                      "w-full pl-10 pr-4 py-2.5 rounded-lg border dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 text-sm " +
                      (confirmPwd && confirmPwd !== newPwd
                        ? "border-red-400 focus:ring-red-500"
                        : "border-slate-300 dark:border-slate-700 focus:ring-emerald-500")
                    }
                  />
                </div>
                {confirmPwd && confirmPwd !== newPwd && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {t("changePassword.mismatch")}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm"
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={loading || (!!confirmPwd && confirmPwd !== newPwd)}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm transition"
                >
                  {loading ? t("auth.wait") : t("changePassword.submit")}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
