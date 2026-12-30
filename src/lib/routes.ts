/**
 * Lite's screens, one URL each, so a link (or the QR code from the studio) opens the same place:
 *
 *   /                          Beranda: workspaces
 *   /w/:p                      workspace, tab Cerita
 *   /w/:p/karakter             workspace, tab Karakter
 *   /w/:p/aset                 workspace, tab Aset
 *   /w/:p/lainnya              workspace, tab Setelan
 *   /w/:p/atur/:section       one group of the workspace's settings (SETTINGS)
 *   /w/:p/k/:c                 one character
 *   /w/:p/k/:c/:part           one part of a character (CHARACTER_PARTS)
 *   /w/:p/s/:s                 a scene
 *   /w/:p/s/:s/b/:b            a block's editor
 *   /profil                    the account, the app's settings, links out
 *   /harga                     plans and prices
 *   /checkout/:plan            buying a plan
 *   /bayar/:id                 a payment's status (the payment page sends the payer back here)
 *
 * Any other address is "lost": the page that says so.
 */
export type WorkspaceTab = "cerita" | "karakter" | "aset" | "lainnya";

/** Groups of a workspace's settings, by their address. */
export const SETTINGS = ["cerita", "ponsel", "chat", "discord", "facebook"] as const;
export type SettingsSection = (typeof SETTINGS)[number];

/** What can be edited about a character, by address. */
export const CHARACTER_PARTS = ["profil", "akun", "ponsel", "kontak", "hubungan"] as const;
export type CharacterPart = (typeof CHARACTER_PARTS)[number];

export type Route =
  | { name: "home" }
  | { name: "workspace"; projectId: string; tab: WorkspaceTab }
  | { name: "settings"; projectId: string; section: SettingsSection }
  | { name: "character"; projectId: string; characterId: string; part?: CharacterPart }
  | { name: "scene"; projectId: string; sceneId: string }
  | { name: "block"; projectId: string; sceneId: string; blockId: string }
  | { name: "profile" }
  | { name: "plans" }
  | { name: "checkout"; plan: string }
  | { name: "payment"; paymentId: string }
  | { name: "lost"; path: string };

export function parse(pathname: string): Route {
  let parts: string[];
  try {
    parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return { name: "lost", path: pathname }; // a cut-off "%" in a mistyped link
  }
  if (!parts.length || pathname === "/index.html") return { name: "home" };
  if (parts[0] === "profil") return { name: "profile" };
  if (parts[0] === "harga") return { name: "plans" };
  if (parts[0] === "checkout") return parts[1] ? { name: "checkout", plan: parts[1] } : { name: "plans" };
  if (parts[0] === "bayar") return parts[1] ? { name: "payment", paymentId: parts[1] } : { name: "plans" };
  if (parts[0] !== "w" || !parts[1]) return { name: "lost", path: pathname };
  const projectId = parts[1];
  if (parts[2] === "s" && parts[3]) {
    if (parts[4] === "b" && parts[5]) return { name: "block", projectId, sceneId: parts[3], blockId: parts[5] };
    return { name: "scene", projectId, sceneId: parts[3] };
  }
  if (parts[2] === "k" && parts[3]) {
    const part = CHARACTER_PARTS.find((p) => p === parts[4]);
    return { name: "character", projectId, characterId: parts[3], ...(part && { part }) };
  }
  if (parts[2] === "atur") {
    const section = SETTINGS.find((s) => s === parts[3]);
    return section ? { name: "settings", projectId, section } : { name: "workspace", projectId, tab: "lainnya" };
  }
  if (parts[2] === "karakter") return { name: "workspace", projectId, tab: "karakter" };
  if (parts[2] === "aset") return { name: "workspace", projectId, tab: "aset" };
  if (parts[2] === "lainnya") return { name: "workspace", projectId, tab: "lainnya" };
  return { name: "workspace", projectId, tab: "cerita" };
}

const seg = encodeURIComponent;

export function pathOf(route: Route): string {
  switch (route.name) {
    case "home":
      return "/";
    case "workspace":
      return route.tab === "cerita" ? `/w/${seg(route.projectId)}` : `/w/${seg(route.projectId)}/${route.tab}`;
    case "settings":
      return `/w/${seg(route.projectId)}/atur/${route.section}`;
    case "character":
      return `/w/${seg(route.projectId)}/k/${seg(route.characterId)}${route.part ? `/${route.part}` : ""}`;
    case "scene":
      return `/w/${seg(route.projectId)}/s/${seg(route.sceneId)}`;
    case "block":
      return `/w/${seg(route.projectId)}/s/${seg(route.sceneId)}/b/${seg(route.blockId)}`;
    case "profile":
      return "/profil";
    case "plans":
      return "/harga";
    case "checkout":
      return `/checkout/${seg(route.plan)}`;
    case "payment":
      return `/bayar/${seg(route.paymentId)}`;
    case "lost":
      return route.path;
  }
}

/**
 * What going from one screen to another walks away from: the whole workspace, one block's editor,
 * or nothing that needs a question (moving between the screens of one workspace).
 */
export function leaves(from: Route, to: Route): { projectId: string; blockId?: string } | null {
  if (!("projectId" in from)) return null;
  if (!("projectId" in to) || to.projectId !== from.projectId) return { projectId: from.projectId };
  if (from.name === "block" && !(to.name === "block" && to.blockId === from.blockId)) return { projectId: from.projectId, blockId: from.blockId };
  return null;
}

/** One level up: where Kembali goes when there is no earlier page in this app to go back to. */
export function parentOf(route: Route): Route | null {
  switch (route.name) {
    case "home":
      return null;
    case "workspace":
      return route.tab === "cerita" ? { name: "home" } : { name: "workspace", projectId: route.projectId, tab: "cerita" };
    case "settings":
      return { name: "workspace", projectId: route.projectId, tab: "lainnya" };
    case "character":
      return route.part ? { name: "character", projectId: route.projectId, characterId: route.characterId } : { name: "workspace", projectId: route.projectId, tab: "karakter" };
    case "scene":
      return { name: "workspace", projectId: route.projectId, tab: "cerita" };
    case "block":
      return { name: "scene", projectId: route.projectId, sceneId: route.sceneId };
    case "profile":
    case "plans":
    case "lost":
      return { name: "home" };
    case "checkout":
    case "payment":
      return { name: "plans" };
  }
}
