import { tr } from "@/lib/ui-language";
import { lazy, Suspense, useEffect } from "react";
import { toast } from "sonner";
import { currentEntitlements, useAccountStore } from "@/features/account/account-store";
import { PRELAUNCH } from "@/features/account/plans";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { navigate, useRoute, type Route } from "~/lib/router";
import { ScreenLoading } from "~/ui/loading";
import { HomeScreen } from "~/screens/home";

// Beranda is the first screen; the workspace, the scene and the editors load after it (Lite 02 budget).
const loadWorkspace = () => import("~/screens/workspace");
const WorkspaceScreen = lazy(() => loadWorkspace().then((m) => ({ default: m.WorkspaceScreen })));
const SceneScreen = lazy(() => import("~/screens/scene").then((m) => ({ default: m.SceneScreen })));
const BlockScreen = lazy(() => import("~/screens/block").then((m) => ({ default: m.BlockScreen })));
const CharacterScreen = lazy(() => import("~/screens/character").then((m) => ({ default: m.CharacterScreen })));
const SettingsScreen = lazy(() => import("~/screens/settings").then((m) => ({ default: m.SettingsScreen })));
const ProfileScreen = lazy(() => import("~/screens/profile").then((m) => ({ default: m.ProfileScreen })));
const LostScreen = lazy(() => import("~/ui/not-found").then((m) => ({ default: m.LostScreen })));
// Plans and paying: rarely opened, so they stay out of the first load.
const loadBilling = () => import("~/screens/billing");
const PlansScreen = lazy(() => loadBilling().then((m) => ({ default: m.PlansScreen })));
const CheckoutScreen = lazy(() => loadBilling().then((m) => ({ default: m.CheckoutScreen })));
const PaymentScreen = lazy(() => loadBilling().then((m) => ({ default: m.PaymentScreen })));

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case "home":
      return <HomeScreen />;
    case "workspace":
      return <WorkspaceScreen projectId={route.projectId} tab={route.tab} />;
    case "scene":
      return <SceneScreen projectId={route.projectId} sceneId={route.sceneId} />;
    case "block":
      return <BlockScreen projectId={route.projectId} sceneId={route.sceneId} blockId={route.blockId} />;
    case "character":
      return <CharacterScreen projectId={route.projectId} characterId={route.characterId} part={route.part} />;
    case "settings":
      return <SettingsScreen projectId={route.projectId} section={route.section} />;
    case "profile":
      return <ProfileScreen />;
    case "plans":
      return <PlansScreen />;
    case "checkout":
      return <CheckoutScreen plan={route.plan} />;
    case "payment":
      return <PaymentScreen paymentId={route.paymentId} />;
    case "lost":
      return <LostScreen />;
  }
}

/**
 * Waits only for the workspaces kept on this phone (IndexedDB, a few milliseconds), not for the
 * account: the API may be slow or offline, and the stored workspaces can show meanwhile.
 * Screens that depend on the account read its status themselves.
 */
export function App() {
  const route = useRoute();
  const hydrated = useWorkspaceStore((s) => s.hasHydrated);
  const key = JSON.stringify(route);

  // A new screen starts at the top, and screen readers hear its title.
  useEffect(() => {
    window.scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>("main h1, header h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [key]);

  // The studio's editors ask for the upgrade dialog on a locked app or the workspace limit; on the phone that is the Paket screen.
  const upgrade = useAccountStore((s) => s.upgrade);
  useEffect(() => {
    if (!upgrade) return;
    useAccountStore.getState().closeUpgrade();
    if (upgrade.kind === "projects") {
      const { tier, projectLimit } = currentEntitlements();
      toast(tr("Maksimal $0 workspace$1", projectLimit, PRELAUNCH ? " " + tr("selama prelaunch") : ""), { id: "project-limit", description: tr("Hapus yang tidak dipakai untuk membuat yang baru.") });
      // No plan gives more room: every account has the same limit during prelaunch, and Pro is the top tier.
      if (PRELAUNCH || tier === "pro") return;
    }
    navigate({ name: "plans" });
  }, [upgrade]);

  // Once the first screen is up, fetch the workspace screen in the background: opening one is then instant.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 1500));
    idle(() => void loadWorkspace());
  }, []);

  // Until the stored workspaces are read: nothing of our own, the system's launch screen stays.
  if (!hydrated) return null;
  return (
    <Suspense fallback={<ScreenLoading />}>
      <Screen key={key} route={route} />
    </Suspense>
  );
}
