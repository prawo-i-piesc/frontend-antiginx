/**
 * Notifications in the bell: backend-antiginx docs/Backend/Notifications.md.
 *
 * One per account scan that finished from a schedule, or whose risk rose
 * above the site's previous completed scan.
 */

import type { ScanStatus } from "@/app/lib/api";
import { request } from "@/app/lib/request";

export interface Notification {
  id: string;
  scan_id: string;
  /** Null for a scan the user started; it is here only because its risk rose. */
  schedule_id: string | null;
  target_url: string;
  /** How the scan ended. */
  scan_status: Extract<ScanStatus, "COMPLETED" | "FAILED">;
  /** Null when the scan failed or has no test outcome. */
  risk: number | null;
  /** Null when the site had no earlier completed scan on this account. */
  previous_risk: number | null;
  created_at: string;
  read_at: string | null;
  favicon: string | null;
}

export interface NotificationList {
  notifications: Notification[];
  unread: number;
}

export function getNotifications(signal?: AbortSignal): Promise<NotificationList> {
  return request<NotificationList>("/api/users/notifications", { signal });
}

/** Marks the given notifications as read, or all of them without ids. Resolves to the new unread count. */
export async function markNotificationsRead(ids?: string[]): Promise<number> {
  const body = await request<{ unread: number }>("/api/users/notifications/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ids ? { ids } : {}),
  });
  return body.unread;
}
