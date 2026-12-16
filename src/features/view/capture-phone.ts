import { captureCurrentScreen } from "@/features/simulator/preview/capture-story";
import type { OutputSize } from "@/features/simulator/preview/output-sizes";

/** One layout pass; a timer too, since a background tab (the share sheet open) may hold frames back. */
const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
    setTimeout(resolve, 50);
  });

/**
 * The phone's picture, taken from a copy of it so the phone on screen never moves.
 *
 * The studio's captureCurrentScreen works on the live phone: it hides the chat composer and
 * scrolls every box to the top while the copy is made. On a phone that showed as the screen
 * jumping, and near the end of a long chat the hidden composer made the list shorter, so the
 * browser pulled the scroll up and the picture came out shifted from the crop box.
 *
 * Here the phone is copied (unseen, same size and scale), each box of the copy is scrolled
 * where the live one is, and each composer is replaced by an empty block of its height, so the
 * list keeps its length. The copy is what gets drawn; the live phone is left as it is.
 */
export async function capturePhone(root: HTMLElement, size: OutputSize, cropY: number): Promise<Blob> {
  const box = root.getBoundingClientRect();
  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  holder.inert = true;
  // On the page but unseen (behind everything, transparent): a copy far off screen would keep
  // its lazy pictures from ever loading, and the picture would wait for them forever.
  holder.style.cssText = `position:fixed;left:0;top:0;width:${box.width}px;height:${box.height}px;opacity:0;z-index:-1;pointer-events:none;overflow:hidden;`;
  const copy = root.cloneNode(true) as HTMLElement;
  for (const img of copy.querySelectorAll("img")) img.loading = "eager";
  holder.append(copy);

  // Pairs of live and copied elements, in the same order (taken before anything is added).
  const live = [root, ...root.querySelectorAll<HTMLElement>("*")];
  const copied = [copy, ...copy.querySelectorAll<HTMLElement>("*")];

  document.body.append(holder);
  try {
    // A composer out of the picture, its space kept: the list stays as long as on screen.
    live.forEach((el, i) => {
      if (!el.hasAttribute("data-sim-composer")) return;
      const twin = copied[i];
      const spacer = document.createElement("div");
      spacer.style.cssText = `height:${el.offsetHeight}px;flex-shrink:0;`;
      twin.before(spacer);
      twin.style.setProperty("display", "none", "important");
    });
    // The copy's pictures at their real size first, or its lists would be shorter than the
    // live ones and a scroll position near the end would not fit.
    await Promise.all([...copy.querySelectorAll("img")].map((img) => (img.complete ? null : img.decode().catch(() => {}))));
    await nextFrame();
    // Every scrolled box of the copy where the author left the live one.
    live.forEach((el, i) => {
      if (el.scrollTop) copied[i].scrollTop = el.scrollTop;
      if (el.scrollLeft) copied[i].scrollLeft = el.scrollLeft;
    });
    return await captureCurrentScreen(copy, size, cropY);
  } finally {
    holder.remove();
  }
}
