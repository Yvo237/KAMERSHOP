import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw, Trash2 } from "lucide-react";

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * ErrorBoundary global.
 * Évite la page blanche en cas d'erreur de rendu : affiche un écran d'erreur
 * lisible avec deux actions de récupération (recharger / vider le cache local).
 *
 * Note : ne capture PAS les erreurs asynchrones (setTimeout, fetch...). Pour ces
 * cas, utiliser try/catch ou window.addEventListener("error").
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // En production : reporter vers Sentry ici
    // Sentry.captureException(error, { extra: info });
    void error; void info;
  }

  handleReload = () => {
    window.location.reload();
  };

  handleHardReset = () => {
    if (!confirm("Cette action va supprimer toutes les données locales (panier, commandes de démo, préférences). Continuer ?")) return;
    try {
      // On efface tout sauf l'authentification utilisateur (pour ne pas le déconnecter)
      const keysToWipe = [
        "kamershop-store",
        "kamershop_theme",
        "kamershop_lang",
      ];
      keysToWipe.forEach((k) => localStorage.removeItem(k));
    } catch {/* noop */}
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-10">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 sm:p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
            <AlertTriangle className="w-9 h-9 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Oups, quelque chose s'est mal passé
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Une erreur inattendue est survenue. Vos données ne sont pas perdues.
            Essayez de recharger la page. Si le problème persiste, réinitialisez les données locales.
          </p>

          {this.state.error?.message && (
            <pre className="mt-4 text-xs text-left bg-slate-100 dark:bg-slate-800 p-3 rounded-lg overflow-x-auto text-red-700 dark:text-red-300">
              {this.state.error.message}
            </pre>
          )}

          <div className="flex flex-col sm:flex-row gap-2 mt-6">
            <button
              onClick={this.handleReload}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Recharger
            </button>
            <button
              onClick={this.handleHardReset}
              className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <Trash2 className="w-4 h-4" /> Réinitialiser
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Besoin d'aide ? <a href="mailto:contact@kamershop.cm" className="text-emerald-600 hover:underline">contact@kamershop.cm</a>
          </p>
        </div>
      </div>
    );
  }
}
