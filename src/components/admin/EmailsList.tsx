import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { useStore } from "../../data/store";

export default function EmailsList() {
  const { t } = useTranslation();
  const emails = useStore((s) => s.emails);
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t("admin.emailsTitle")}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("admin.emailsSub")}</p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {emails.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Mail className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
            <p className="font-semibold">{t("admin.noEmails")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {emails.map((e) => {
              const open = expanded === e.id;
              return (
                <li key={e.id} className="p-4">
                  <button
                    onClick={() => setExpanded(open ? null : e.id)}
                    className="w-full flex items-start gap-3 text-left"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {e.subject}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t("admin.emailTo")} <span className="font-mono">{e.to}</span> - {new Date(e.sentAt).toLocaleString()}
                      </p>
                    </div>
                    {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>

                  {open && (
                    <div className="mt-3 ml-13 bg-slate-50 dark:bg-slate-800 rounded-lg p-4">
                      <pre className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-sans">{e.body}</pre>
                      {e.link && (
                        <a
                          href={e.link}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> {e.link}
                        </a>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
