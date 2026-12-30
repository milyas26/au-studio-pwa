import { Plus } from "lucide-react";

/** The dashed circle where a list's next photo would be: "Scene baru" at the end of a chapter. */
export function EmptyPlace({ size = 44 }: { size?: number }) {
  return (
    <span aria-hidden style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-brand/60">
      <Plus className="size-5" strokeWidth={2.2} />
    </span>
  );
}
