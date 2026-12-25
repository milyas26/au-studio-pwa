import { lazy, Suspense } from "react";
import { LanguageFace } from "@/components/language-face";
import { uiLanguage } from "@/lib/ui-language";

/** The same button before the menu's code is here (or when it can't be loaded). */
function Still({ full }: { full?: boolean }) {
  return (
    <span className="shrink-0 text-muted-foreground">
      <LanguageFace lang={uiLanguage()} full={full} />
    </span>
  );
}

const Menu = lazy(() => import("@/components/language-menu").then((m) => ({ default: m.LanguageMenu }), () => ({ default: Still })));

/** The studio's language menu, loaded after the first screen: its popup code is about 40 KB. */
export function LanguageMenu({ full }: { full?: boolean }) {
  return (
    <Suspense fallback={<Still full={full} />}>
      <Menu full={full} />
    </Suspense>
  );
}
