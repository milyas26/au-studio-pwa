import { doneLabel, tr } from "@/lib/ui-language";
import { goBack } from "~/lib/router";
import { saveThen } from "~/features/drafts/drafts";

/** The right end of an editor's header (a block, a character): Selesai saves, then goes back; Tutup in the demo, where nothing is saved. */
export function DoneButton({ projectId, readOnly }: { projectId: string; readOnly: boolean }) {
  return (
    <button type="button" onClick={() => (readOnly ? goBack() : saveThen(goBack, projectId))} className="min-h-11 rounded-lg px-2.5 text-body font-semibold text-brand active:opacity-60">
      {readOnly ? tr("Tutup") : doneLabel()}
    </button>
  );
}
