/**
 * While something loads. `brand` is the app's opening screen (stored workspaces and the account
 * loading): the logo with "AU Studio by Hubbit", the same markup index.html paints before the
 * scripts arrive. Without it, inside a screen: the logo, quietly.
 */
export function Splash({ brand = false }: { brand?: boolean }) {
  if (brand) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4" role="status" aria-label="Memuat AU Studio">
        <img src="/icon-192.png" alt="" className="size-20 rounded-[22px]" />
        <p className="text-center leading-none" aria-hidden="true">
          <span className="block text-[26px] font-extrabold tracking-tight">
            <span className="text-brand">AU</span> Studio
          </span>
          <span className="mt-1.5 block text-[14px] font-semibold text-muted-foreground">by Hubbit</span>
        </p>
      </div>
    );
  }
  return (
    <div className="flex h-full items-center justify-center" role="status" aria-label="Memuat AU Studio">
      <img src="/icon-192.png" alt="" className="size-14 animate-pulse rounded-2xl" />
    </div>
  );
}
