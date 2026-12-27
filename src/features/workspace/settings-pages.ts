import { tr } from "@/lib/ui-language";
import type { SettingsSection } from "~/lib/routes";

/** A settings page's name, the same on its row in tab Lainnya and on the page. */
export function settingsTitle(section: SettingsSection): string {
  switch (section) {
    case "cerita":
      return tr("Detail cerita");
    case "ponsel":
      return tr("Ponsel di cerita");
    case "chat":
      return tr("Tampilan chat");
    case "discord":
      return tr("Server Discord");
    case "facebook":
      return tr("Grup Facebook");
  }
}
