import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./i18n";
import App from "./App";
import { useStore } from "./data/store";
import ErrorBoundary from "./components/ui/ErrorBoundary";

// ─── Thème ────────────────────────────────────────────────────────────────────
try {
  const theme = useStore.getState().theme;
  if (theme === "dark") document.documentElement.classList.add("dark");
} catch { /* silencieux */ }

// ─── Détection du reset de mot de passe ──────────────────────────────────────
// Supabase envoie le lien sous la forme :
//   http://localhost:5173/?code=bca808bb...&type=recovery
//
// On détecte le ?code + type=recovery ICI, avant que React monte,
// pour ne JAMAIS laisser Supabase ouvrir une session automatiquement.
(function detectReset() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const type = params.get("type");

  // Format PKCE : ?code=xxx&type=recovery  ← c'est votre cas
  if (code && type === "recovery") {
    sessionStorage.setItem("kamershop_reset_token", code);
    sessionStorage.setItem("kamershop_reset_format", "pkce");
    window.history.replaceState(null, "", window.location.pathname);
    return;
  }

  // Format token_hash : ?token_hash=xxx&type=recovery
  const tokenHash = params.get("token_hash");
  if (tokenHash && type === "recovery") {
    sessionStorage.setItem("kamershop_reset_token", tokenHash);
    sessionStorage.setItem("kamershop_reset_format", "token_hash");
    window.history.replaceState(null, "", window.location.pathname);
    return;
  }

  // Depuis /api/auth/callback : ?reset_token=xxx
  const resetToken = params.get("reset_token");
  if (resetToken) {
    sessionStorage.setItem("kamershop_reset_token", resetToken);
    sessionStorage.setItem("kamershop_reset_format", "token_hash");
    window.history.replaceState(null, "", window.location.pathname);
    return;
  }

  // Ancien format hash : #access_token=xxx&type=recovery
  const hash = window.location.hash;
  if (hash.includes("access_token") && hash.includes("type=recovery")) {
    const hp = new URLSearchParams(hash.slice(1));
    const at = hp.get("access_token");
    if (at) {
      sessionStorage.setItem("kamershop_reset_token", at);
      sessionStorage.setItem("kamershop_reset_format", "access_token");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }
})();

window.addEventListener("unhandledrejection", (_e) => {
  // Sentry.captureException(_e.reason)
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
