"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useId, useMemo, useState } from "react";

import { displayUrl } from "@/app/components/charts/domain";
import { riskTone } from "@/app/components/scan/labels";
import { buttonClass, iconButtonClass } from "@/app/components/ui/buttonStyles";
import Dialog from "@/app/components/ui/Dialog";
import RailTooltip from "@/app/components/ui/RailTooltip";
import SiteIcon from "@/app/components/ui/SiteIcon";
import usePolledQuery from "@/app/hooks/usePolledQuery";
import { useI18n } from "@/app/i18n/I18nProvider";
import {
  getNotifications,
  markNotificationsRead,
  type Notification,
  type NotificationList,
} from "@/app/lib/notificationsApi";

/** How often the unread count is refreshed while the tab is visible. */
const POLL_INTERVAL = 60_000;

interface NotificationsContextValue {
  unread: number;
  openList: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue>({
  unread: 0,
  openList: () => {},
});

export function useNotifications(): NotificationsContextValue {
  return useContext(NotificationsContext);
}

/**
 * One poll and one list for the whole shell, however many bells it shows: the
 * sidebar has one, and below lg the top bar has another, so the count is
 * visible without opening the drawer.
 */
export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // A failed refresh keeps the last list and count on screen.
  const { data: loaded, error, reload } = usePolledQuery("notifications", getNotifications, POLL_INTERVAL);
  // Read marks shown at once, before the next load confirms them: every one, or these ids.
  const [readLocally, setReadLocally] = useState<{ all: boolean; ids: string[] }>({ all: false, ids: [] });

  const data = useMemo<NotificationList | null>(() => {
    if (!loaded) return null;
    const isRead = (n: Notification) => n.read_at !== null || readLocally.all || readLocally.ids.includes(n.id);
    const notifications = loaded.notifications.map((n) =>
      isRead(n) && n.read_at === null ? { ...n, read_at: new Date(0).toISOString() } : n,
    );
    const newlyRead = loaded.notifications.filter((n) => n.read_at === null && isRead(n)).length;
    return { notifications, unread: Math.max(loaded.unread - newlyRead, 0) };
  }, [loaded, readLocally]);

  const openList = useCallback(() => {
    setOpen(true);
    reload();
  }, [reload]);

  const markRead = useCallback(
    async (ids?: string[]) => {
      setReadLocally((current) => (ids ? { ...current, ids: [...current.ids, ...ids] } : { all: true, ids: [] }));
      try {
        await markNotificationsRead(ids);
      } catch {
        // Not saved, so not shown as read either; the reload brings the server's state.
        setReadLocally({ all: false, ids: [] });
      } finally {
        reload();
      }
    },
    [reload],
  );

  return (
    <NotificationsContext.Provider value={{ unread: data?.unread ?? 0, openList }}>
      {children}
      <NotificationsDialog
        open={open}
        onClose={() => setOpen(false)}
        data={data}
        failed={error !== undefined}
        onRetry={reload}
        onMarkRead={markRead}
      />
    </NotificationsContext.Provider>
  );
}

/** The bell: an icon with the unread count beside it, named in full for screen readers. */
export function NotificationsBell({ tooltip }: { tooltip?: "right" | "top" }) {
  const { t } = useI18n();
  const { unread, openList } = useNotifications();
  const label = t.notifications.bell(unread);

  const button = (
    <button type="button" onClick={openList} aria-label={label} className={`relative ${iconButtonClass("ghost")}`}>
      <i className={unread > 0 ? "ri-notification-3-fill" : "ri-notification-3-line"} aria-hidden="true" />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-cyan-700 px-1 text-[10px] leading-4 font-semibold text-white tabular-nums dark:bg-cyan-400 dark:text-zinc-950"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </button>
  );

  if (!tooltip) return button;
  return (
    <RailTooltip label={label} side={tooltip}>
      {button}
    </RailTooltip>
  );
}

function NotificationsDialog({
  open,
  onClose,
  data,
  failed,
  onRetry,
  onMarkRead,
}: {
  open: boolean;
  onClose: () => void;
  data: NotificationList | null;
  failed: boolean;
  onRetry: () => void;
  onMarkRead: (ids?: string[]) => Promise<void>;
}) {
  const { t } = useI18n();
  const id = useId();
  const router = useRouter();
  const copy = t.notifications;

  function openScan(notification: Notification) {
    if (!notification.read_at) void onMarkRead([notification.id]);
    onClose();
    router.push(`/dashboard/scanner/${notification.scan_id}`);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy={`${id}-title`}
      closeOnBackdrop
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-zinc-300 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/70 dark:border-zinc-700/60 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <div className="flex max-h-[min(36rem,calc(100dvh-4rem))] flex-col">
        <div className="border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <h2 id={`${id}-title`} className="flex-1 text-base font-semibold">
              {copy.title}
            </h2>
            <button type="button" onClick={onClose} aria-label={copy.close} className={iconButtonClass("ghost", "sm")}>
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
          {/* Under the title rather than beside it, so the close button stays in reach on a phone. */}
          {data && data.unread > 0 ? (
            <button
              type="button"
              onClick={() => void onMarkRead()}
              className={`-ml-2 mt-1 ${buttonClass("ghost", "sm")}`}
            >
              <i className="ri-check-double-line" aria-hidden="true" />
              {copy.markAllRead}
            </button>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-theme">
          {!data && failed ? (
            <div className="space-y-3 px-5 py-6 text-sm" role="alert">
              <p className="text-zinc-600 dark:text-zinc-400">{copy.loadError}</p>
              <button type="button" onClick={onRetry} className={buttonClass("secondary", "sm")}>
                {copy.retry}
              </button>
            </div>
          ) : !data ? (
            <p className="px-5 py-6 text-sm text-zinc-600 dark:text-zinc-400" aria-busy="true">
              …
            </p>
          ) : data.notifications.length === 0 ? (
            <p className="px-5 py-6 text-sm text-zinc-600 dark:text-zinc-400">{copy.empty}</p>
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {data.notifications.map((notification) => (
                <li key={notification.id}>
                  <NotificationRow notification={notification} onOpen={() => openScan(notification)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Dialog>
  );
}

function NotificationRow({ notification, onOpen }: { notification: Notification; onOpen: () => void }) {
  const { t, format } = useI18n();
  const copy = t.notifications;
  const unread = !notification.read_at;
  const address = displayUrl(notification.target_url);

  const title = notification.schedule_id ? copy.scheduled : copy.riskRose;
  const { risk, previous_risk: previous } = notification;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${unread ? `${copy.unread}. ` : ""}${title}. ${copy.open(address)}`}
      className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 dark:hover:bg-zinc-800/50 dark:focus-visible:bg-zinc-800/50"
    >
      <SiteIcon hash={notification.favicon} className="mt-0.5" />
      <span className="min-w-0 flex-1">
        <span
          className={`block text-sm ${unread ? "font-semibold" : "font-medium text-zinc-700 dark:text-zinc-300"}`}
        >
          {title}
        </span>
        <span className="block truncate text-sm text-zinc-700 dark:text-zinc-300">{address}</span>
        <span className="flex flex-wrap gap-x-2 text-xs text-zinc-600 dark:text-zinc-400">
          {notification.scan_status === "FAILED" ? (
            <span>{copy.failed}</span>
          ) : risk === null ? null : (
            <span className={`tabular-nums ${riskTone(risk)}`}>
              {previous !== null && previous !== risk ? copy.riskChange(previous, risk) : copy.risk(risk)}
            </span>
          )}
          <span className="tabular-nums">{format.dateTime(notification.created_at)}</span>
        </span>
      </span>
      {unread ? (
        <i className="ri-mail-unread-line mt-0.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
      ) : null}
    </button>
  );
}
