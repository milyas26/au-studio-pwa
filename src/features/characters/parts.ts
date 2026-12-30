import { tr } from "@/lib/ui-language";
import type { CharacterPart } from "~/lib/routes";

/** A part's name, the same on its row and on its page. */
export function partTitle(part: CharacterPart): string {
  switch (part) {
    case "profil":
      return tr("Profil");
    case "akun":
      return tr("Media sosial");
    case "ponsel":
      return tr("Ponsel");
    case "kontak":
      return tr("Kontak");
    case "hubungan":
      return tr("Hubungan");
  }
}
