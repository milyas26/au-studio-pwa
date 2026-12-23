import { useSyncExternalStore } from "react";
import { parentOf, parse, pathOf, type Route } from "./routes";

export * from "./routes";

/* ------------------------------------------------------------------ history */

interface HistoryState {
  /** How many pages of this app are behind this one (survives reloads). */
  depth: number;
  /** Set on the entry an open sheet added (see openLayer). */
  layer?: number;
}

const state = (): HistoryState => (history.state && typeof history.state.depth === "number" ? history.state : { depth: 0 });
const depth = () => state().depth;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

let snapshot = { path: location.pathname, route: parse(location.pathname) };
/** True while a back press is being undone (see setBackGuard): the address is briefly another page's. */
let held = false;
const read = () => {
  if (!held && snapshot.path !== location.pathname) snapshot = { path: location.pathname, route: parse(location.pathname) };
  return snapshot.route;
};

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, read);
}

export const currentRoute = read;

export function navigate(to: Route, { replace = false }: { replace?: boolean } = {}) {
  const path = pathOf(to);
  if (path === location.pathname && !state().layer) return;
  // Leaving from inside a sheet (a choice in it opens a page): the new page takes the sheet's
  // entry, so Kembali on it returns to the page under the sheet, not to the closed sheet.
  if (state().layer && !replace) {
    layers.length = 0;
    history.replaceState({ depth: depth() + 1 } satisfies HistoryState, "", path);
    shownDepth = depth();
    return emit();
  }
  if (replace) history.replaceState({ depth: depth() } satisfies HistoryState, "", path);
  else history.pushState({ depth: depth() + 1 } satisfies HistoryState, "", path);
  shownDepth = depth();
  emit();
}

/** Kembali: the previous page when it is one of ours, else one level up (a link opened straight into a scene). */
export function goBack() {
  if (closeTopLayer()) return;
  if (depth() > 0) return history.back();
  const parent = parentOf(read());
  if (parent) navigate(parent, { replace: true });
}

/* -------------------------------------------------------------------- guard */

/**
 * Asked when history moves to another page (the system's back, a back swipe, or Kembali): return
 * null to let it through, or what to do instead. The page then stays as it was, and that function
 * gets `go`, which repeats the move.
 */
type BackGuard = (from: Route, to: Route) => ((go: () => void) => void) | null;
let guard: BackGuard = () => null;
export const setBackGuard = (fn: BackGuard) => void (guard = fn);

/** The depth of the page on screen, to know how far a popstate moved. */
let shownDepth = depth();

/* ------------------------------------------------------------------- layers */

/**
 * An open sheet adds a history entry (same URL), so the system's back (Android's back button,
 * the browser's, a back swipe) closes the sheet instead of leaving the page. Closing the sheet
 * from its own button takes that entry away again.
 */
interface Layer {
  id: number;
  close: () => void;
}
const layers: Layer[] = [];
let nextLayer = 1;
/** history.back() calls we made ourselves, whose popstate is not a back press. */
let ownPops = 0;

export function openLayer(close: () => void): () => void {
  const layer: Layer = { id: nextLayer++, close };
  layers.push(layer);
  history.pushState({ depth: depth(), layer: layer.id } satisfies HistoryState, "", location.href);
  return () => {
    const i = layers.indexOf(layer);
    if (i < 0) return; // closed by a back press: its entry is gone already
    layers.splice(i, 1);
    // Still on its entry (not moved to another page meanwhile): take the entry away.
    if (state().layer === layer.id) {
      ownPops++;
      history.back();
    }
  };
}

/** Closes the newest open sheet; true when there was one. */
export function closeTopLayer(): boolean {
  const top = layers.at(-1);
  if (!top) return false;
  // Through history, so the entry it added goes too: the popstate below closes it.
  history.back();
  return true;
}

/** Runs `fn` once the history entries of sheets just closed are gone (their history.back() has landed). */
const settled: (() => void)[] = [];
export function whenSettled(fn: () => void) {
  if (ownPops === 0) fn();
  else settled.push(fn);
}

/**
 * On the entry of a sheet that is gone: it closed in the same moment another opened, so its entry
 * stayed under the other's (or the page was reloaded with it open). Nothing is there to go back to.
 */
const onDeadLayer = () => state().layer !== undefined && !layers.some((l) => l.id === state().layer);

window.addEventListener("popstate", () => {
  if (ownPops > 0) {
    if (onDeadLayer()) return history.back();
    ownPops--;
    held = false;
    if (ownPops === 0) settled.splice(0).forEach((fn) => fn());
    return;
  }
  // A back press while a sheet is open: that sheet's entry was just left, so close the sheet.
  const top = layers.at(-1);
  if (top && state().layer !== top.id) {
    layers.pop();
    top.close();
    if (onDeadLayer()) {
      ownPops++;
      history.back();
    }
    return;
  }
  const moved = depth() - shownDepth;
  const ask = moved !== 0 && guard(snapshot.route, parse(location.pathname));
  if (ask) {
    // A popstate can't be cancelled: go back to the page still on screen, then ask.
    held = true;
    ownPops++;
    settled.push(() => ask(() => history.go(moved)));
    history.go(-moved);
    return;
  }
  shownDepth = depth();
  emit();
});

if (!history.state || typeof history.state.depth !== "number") history.replaceState({ depth: 0 } satisfies HistoryState, "", location.pathname + location.search);
