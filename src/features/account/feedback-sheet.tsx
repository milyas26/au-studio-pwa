import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { tr } from "@/lib/ui-language";
import { FEEDBACK_MAX, feedbackKindOptions, sendFeedback, type FeedbackKind } from "@/features/feedback/feedback";
import { Button } from "~/ui/button";
import { Segmented } from "~/ui/segmented";
import { Sheet, SheetFooter } from "~/ui/sheet";

/** A message to the AU Studio team, for signed-in people. Closing it keeps what was typed until it is sent. */
export function FeedbackSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>("idea");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const id = useId();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || !message.trim()) return;
    setSending(true);
    setError(undefined);
    try {
      await sendFeedback({ kind, message: message.trim() });
      setMessage("");
      setKind("idea");
      onClose();
      toast.success(tr("Feedback terkirim. Terima kasih!"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={tr("Kirim feedback")} description={tr("Ceritakan idemu atau masalah yang kamu temui. Tim AU Studio akan membacanya.")}>
      <form onSubmit={submit} className="pt-1">
        <Segmented label={tr("Jenis feedback")} options={feedbackKindOptions().map(([id, label]) => ({ id, label }))} value={kind} onChange={setKind} />
        <div className="pb-4">
          <label htmlFor={id} className="mt-4 mb-1.5 block text-caption font-medium text-muted-foreground">
            {tr("Isi feedback")}
          </label>
          <textarea
            id={id}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={FEEDBACK_MAX}
            rows={6}
            required
            aria-describedby={error ? `${id}-error` : undefined}
            placeholder={kind === "bug" ? tr("Apa yang terjadi, dan di bagian mana?") : tr("Tulis di sini…")}
            className="block w-full resize-none rounded-xl border bg-background px-3.5 py-2.5 text-body outline-none focus:border-brand"
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="mt-1.5 text-caption text-destructive">
              {error}
            </p>
          )}
        </div>
        <SheetFooter>
          <Button size="lg" type="submit" disabled={sending || !message.trim()}>
            {sending ? tr("Mengirim…") : tr("Kirim feedback")}
          </Button>
        </SheetFooter>
      </form>
    </Sheet>
  );
}
