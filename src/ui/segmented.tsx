import { cn } from "~/lib/cn";
import { RadioGroup } from "@/components/ui/radio-group";

/**
 * A segmented control drawn like iOS's: a grey track 32pt tall, the chosen segment a white
 * raised thumb, 13pt semibold labels. Each segment takes taps 44pt tall, past the track it draws.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly { id: T; label: string; description?: string }[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <RadioGroup aria-label={label} className={cn("flex min-h-8 rounded-[9px] bg-secondary p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          aria-label={o.description ? `${o.label}, ${o.description}` : undefined}
          onClick={() => onChange(o.id)}
          className={cn(
            "relative flex-1 whitespace-nowrap before:absolute before:inset-x-0 before:-inset-y-2 rounded-[7px] text-note font-semibold tabular-nums transition-colors",
            value === o.id ? "bg-surface text-foreground shadow-[0_3px_8px_oklch(0_0_0/0.12),0_3px_1px_oklch(0_0_0/0.04)]" : "text-foreground/70",
          )}
        >
          {o.label}
        </button>
      ))}
    </RadioGroup>
  );
}
