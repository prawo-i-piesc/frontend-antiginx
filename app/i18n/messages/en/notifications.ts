import { pluralEn } from "@/app/i18n/plural";

/** The bell at the foot of the sidebar and the list it opens. */
const notifications = {
  title: "Notifications",
  /** The bell's name, with the unread count when there is one. */
  bell: (unread: number) => (unread > 0 ? `Notifications, ${unread} unread` : "Notifications"),
  markAllRead: "Mark all as read",
  close: "Close notifications",
  empty: "Nothing yet. Finished scheduled scans and sites whose risk went up show up here.",
  loadError: "We could not load your notifications.",
  retry: "Try again",
  unread: "Unread",
  scheduled: "Scheduled scan",
  riskRose: "Risk went up",
  failed: "The scan did not finish",
  risk: (risk: number) => `Risk ${risk}`,
  riskChange: (from: number, to: number) => `Risk ${from} → ${to}`,
  open: (url: string) => `Open the scan of ${url}`,
  announce: (count: number) => `${count} new ${pluralEn(count, "notification", "notifications")}`,
};

export default notifications;
