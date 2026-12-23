import { useEffect } from "react";
import { openLayer, whenSettled } from "~/lib/router";

/** The studio's open lists, menus, popovers and dialogs (Radix), which it adds straight to <body>. Tooltips are not something to go back from. */
const isOverlay = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement &&
  !(node instanceof HTMLDialogElement) &&
  (node.matches('[role="dialog"], [role="alertdialog"]') || (node.matches("[data-radix-popper-content-wrapper]") && !node.querySelector('[role="tooltip"]')));

/**
 * The system's back closes what the studio's editor has open instead of leaving the page, as it
 * does for Lite's own sheets. The studio's components know nothing of Lite's history, so this
 * watches them come and go; closing one is the Escape key they already listen to.
 */
export function useStudioOverlays() {
  useEffect(() => {
    const open = new Map<Node, () => void>();
    let watching = true;
    const escape = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    const observer = new MutationObserver((records) => {
      for (const node of records.flatMap((r) => [...r.removedNodes])) {
        if (node.isConnected) continue;
        open.get(node)?.();
        open.delete(node);
      }
      for (const node of records.flatMap((r) => [...r.addedNodes])) {
        if (!isOverlay(node)) continue;
        // One that replaces another waits until the other's history entry is gone.
        whenSettled(() => {
          if (watching && node.isConnected && !open.has(node)) open.set(node, openLayer(escape));
        });
      }
    });
    observer.observe(document.body, { childList: true });
    return () => {
      watching = false;
      observer.disconnect();
      open.forEach((release) => release());
    };
  }, []);
}
