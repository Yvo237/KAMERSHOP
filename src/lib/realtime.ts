/**
 * ============================================================================
 * KamerShop — Notifications temps réel (Supabase Realtime)
 * ============================================================================
 * Abonnement WebSocket aux nouvelles notifications admin.
 * Utilise le client Supabase défini dans src/lib/supabase.ts.
 *
 * Pré-requis Supabase :
 *
 * Pré-requis Supabase :
 *   Dashboard → Database → Replication → admin_notifications → Insert
 * ============================================================================
 */

import { supabaseClient } from "./supabase";
import type { AdminNotification } from "../data/types";

type NotifCallback = (notif: AdminNotification) => void;

/**
 * S'abonne aux nouvelles notifications admin en temps réel (WebSocket).
 * Retourne une fonction unsubscribe à appeler dans le cleanup useEffect.
 *
 * Pré-requis Supabase :
 *   Dashboard → Database → Replication → admin_notifications → Insert
 */
export function subscribeToAdminNotifications(
  onNew: NotifCallback,
): () => void {
  const channel = supabaseClient
    .channel("admin-notifications")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "admin_notifications" },
      (payload) => {
        const row = payload.new as Record<string, unknown>;
        const notif: AdminNotification = {
          id: row.id as string,
          type: row.type as AdminNotification["type"],
          title: row.title as string,
          message: (row.message as string) ?? "",
          relatedId: (row.related_id as string) ?? undefined,
          read: (row.read as boolean) ?? false,
          createdAt: row.created_at as string,
        };
        onNew(notif);
      },
    )
    .subscribe();

  return () => {
    supabaseClient.removeChannel(channel);
  };
}

/**
 * Insère une notification admin dans Supabase.
 * Le déclencheur Realtime la dispatche ensuite à tous les onglets admin connectés.
 */
export async function persistAdminNotification(
  notif: Omit<AdminNotification, "id" | "createdAt" | "read">,
): Promise<void> {
  await supabaseClient.from("admin_notifications").insert({
    type: notif.type,
    title: notif.title,
    message: notif.message,
    related_id: notif.relatedId ?? null,
    read: false,
  });
}
