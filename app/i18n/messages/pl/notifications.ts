import { pluralPl } from "@/app/i18n/plural";
import type { Messages } from "@/app/i18n/messages/en";

const notifications: Messages["notifications"] = {
  title: "Powiadomienia",
  bell: (unread) => (unread > 0 ? `Powiadomienia, nieprzeczytane: ${unread}` : "Powiadomienia"),
  markAllRead: "Oznacz wszystkie jako przeczytane",
  close: "Zamknij powiadomienia",
  empty: "Na razie nic. Pojawią się tu zakończone skany z harmonogramów i witryny, którym wzrosło ryzyko.",
  loadError: "Nie udało się wczytać powiadomień.",
  retry: "Spróbuj ponownie",
  unread: "Nieprzeczytane",
  scheduled: "Skan z harmonogramu",
  riskRose: "Ryzyko wzrosło",
  failed: "Skan się nie zakończył",
  risk: (risk) => `Ryzyko ${risk}`,
  riskChange: (from, to) => `Ryzyko ${from} → ${to}`,
  open: (url) => `Otwórz skan ${url}`,
  announce: (count) => `${count} ${pluralPl(count, "nowe powiadomienie", "nowe powiadomienia", "nowych powiadomień")}`,
};

export default notifications;
