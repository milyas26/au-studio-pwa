/** AU Studio by Hubbit: the logomark and the wordmark, the same as the landing's footer (landing/src/components/logo.tsx). */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src="/logomark.png" alt="" width={32} height={32} className="size-8 shrink-0" />
      <span className="leading-none">
        <span className="block text-[17px] font-extrabold tracking-tight">
          <span className="text-brand">AU</span> <span className="text-foreground">Studio</span>
        </span>
        <span className="block text-[11px] font-semibold text-muted-foreground">by Hubbit</span>
      </span>
    </span>
  );
}
