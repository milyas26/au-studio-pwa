import { tr } from "@/lib/ui-language";
import { useEffect, useId, useRef, useState } from "react";
import { Sheet, SheetFooter } from "./sheet";
import { Button } from "./button";

interface PromptProps {
  open: boolean;
  onClose: () => void;
  title: string;
  label: string;
  initial: string;
  onSubmit: (value: string) => void;
  submitLabel?: string;
  maxLength?: number;
  /** Saving it empty is an answer too (an optional label). */
  optional?: boolean;
  placeholder?: string;
}

/** Mounted each time the sheet opens, so it starts from `initial`. */
function PromptForm({ onClose, label, initial, onSubmit, submitLabel = tr("Simpan"), maxLength = 120, optional, placeholder }: Omit<PromptProps, "open" | "title">) {
  const [value, setValue] = useState(initial);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  // After the sheet is shown: the keyboard opens with the text selected, ready to replace.
  useEffect(() => {
    const t = setTimeout(() => input.current?.select(), 60);
    return () => clearTimeout(t);
  }, []);
  const trimmed = value.trim();
  const submit = () => {
    if (!trimmed && !optional) return;
    onSubmit(trimmed);
    onClose();
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="pt-1"
    >
      <label htmlFor={id} className="mb-1.5 block text-caption font-medium text-muted-foreground">
        {label}
      </label>
      <input
        ref={input}
        id={id}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        enterKeyHint="done"
        autoComplete="off"
        className="min-h-11 w-full rounded-xl border bg-background px-3.5 text-body outline-none focus:border-brand"
      />
      <SheetFooter>
        <Button size="lg" type="submit" disabled={!trimmed && !optional}>
          {submitLabel}
        </Button>
      </SheetFooter>
    </form>
  );
}

/** One text field with Simpan: renaming a workspace, a chapter, a scene. */
export function PromptSheet({ open, onClose, title, ...form }: PromptProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <PromptForm onClose={onClose} {...form} />
    </Sheet>
  );
}
