/**
 * Lite's screens, one URL each, so a link (or the QR code from the studio) opens the same place:
 *
 *   /                          Beranda: workspaces and account
 *   /w/:p                      workspace, tab Cerita
 *   /w/:p/karakter             workspace, tab Karakter
 *   /w/:p/lainnya              workspace, tab Lainnya
 *   /w/:p/k/:c                 one character
 *   /w/:p/s/:s                 a scene (Tulis or Lihat)
 *   /w/:p/s/:s/b/:b            a block's editor
 */
export type WorkspaceTab = "cerita" | "karakter" | "lainnya";

export type Route =
  | { name: "home" }
  | { name: "workspace"; projectId: string; tab: WorkspaceTab }
  | { name: "character"; projectId: string; characterId: string }
  | { name: "scene"; projectId: string; sceneId: string }
  | { name: "block"; projectId: string; sceneId: string; blockId: string };

export function parse(pathname: string): Route {
  const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== "w" || !parts[1]) return { name: "home" };
  const projectId = parts[1];
  if (parts[2] === "s" && parts[3]) {
    if (parts[4] === "b" && parts[5]) return { name: "block", projectId, sceneId: parts[3], blockId: parts[5] };
    return { name: "scene", projectId, sceneId: parts[3] };
  }
  if (parts[2] === "k" && parts[3]) return { name: "character", projectId, characterId: parts[3] };
  if (parts[2] === "karakter") return { name: "workspace", projectId, tab: "karakter" };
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
    case "character":
      return `/w/${seg(route.projectId)}/k/${seg(route.characterId)}`;
    case "scene":
      return `/w/${seg(route.projectId)}/s/${seg(route.sceneId)}`;
    case "block":
      return `/w/${seg(route.projectId)}/s/${seg(route.sceneId)}/b/${seg(route.blockId)}`;
  }
}

/** One level up: where Kembali goes when there is no earlier page in this app to go back to. */
export function parentOf(route: Route): Route | null {
  switch (route.name) {
    case "home":
      return null;
    case "workspace":
      return route.tab === "cerita" ? { name: "home" } : { name: "workspace", projectId: route.projectId, tab: "cerita" };
    case "character":
      return { name: "workspace", projectId: route.projectId, tab: "karakter" };
    case "scene":
      return { name: "workspace", projectId: route.projectId, tab: "cerita" };
    case "block":
      return { name: "scene", projectId: route.projectId, sceneId: route.sceneId };
  }
}
