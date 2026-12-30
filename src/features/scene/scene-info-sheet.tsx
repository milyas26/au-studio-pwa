import { tr } from "@/lib/ui-language";
import { RadioGroup } from "@/components/ui/radio-group";
import { lazy, Suspense, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { getCharacter, getScenePov } from "@/stores/selectors";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project, Scene } from "@/types/story";
import { Sheet, SheetFooter } from "~/ui/sheet";
import { Button } from "~/ui/button";
import { cn } from "~/lib/cn";
import { fieldClass, labelClass } from "~/ui/field";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { WeatherFields, weatherDraft, weatherOf } from "./weather-fields";

function Label({ htmlFor, children }: { htmlFor?: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
    </label>
  );
}

const SceneApps = lazy(() => import("./scene-apps"));

/** Whose phone the scene shows when it picks nobody: the scene before it, or the workspace's. */
function inheritedOwner(project: Project, scene: Scene) {
  const scenes = project.chapters.flatMap((c) => c.scenes);
  const prev = scenes[scenes.findIndex((s) => s.id === scene.id) - 1];
  const id = getScenePov(project, prev?.id).id;
  return { prev: !!prev, character: getCharacter(project, id) };
}

/** Mounted each time the sheet opens, so it starts from the scene as it is. Nothing changes until Simpan. */
function SceneInfoForm({ project, scene, onClose, atOwner }: { project: Project; scene: Scene; onClose: () => void; atOwner?: boolean }) {
  const ownerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!atOwner) return;
    ownerRef.current?.scrollIntoView({ block: "start" });
    ownerRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }, [atOwner]);
  const [title, setTitle] = useState(scene.title);
  const [summary, setSummary] = useState(scene.summary);
  const [location, setLocation] = useState(scene.location);
  const [time, setTime] = useState(scene.storyTime ?? "");
  const [weather, setWeather] = useState(() => weatherDraft(scene.weather));
  const [pov, setPov] = useState(scene.povCharacterId && project.characters.some((c) => c.id === scene.povCharacterId) ? scene.povCharacterId : undefined);
  const ids = { title: useId(), summary: useId(), location: useId(), time: useId(), pov: useId() };
  const inherited = inheritedOwner(project, scene);

  const save = () => {
    useWorkspaceStore.getState().updateScene(scene.id, (s) => {
      s.title = title.trim() || s.title;
      s.summary = summary.trim();
      s.location = location.trim();
      s.storyTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time) ? time : undefined;
      s.weather = weatherOf(weather);
      s.povCharacterId = pov;
    });
    onClose();
  };

  const owners: { id: string | undefined; name: string; hint?: string; avatar?: ReactNode }[] = [
    {
      id: undefined,
      name: inherited.prev ? tr("Ikut scene sebelumnya") : tr("Otomatis"),
      hint: inherited.character ? tr("Sekarang: $0", inherited.character.displayName || inherited.character.name) : undefined,
    },
    ...project.characters.map((c) => ({
      id: c.id,
      name: c.displayName || c.name,
      avatar: <Avatar name={c.displayName || c.name} src={avatarSrc(project, c)} color={c.color} size={30} />,
    })),
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-4.5 pt-1"
    >
      <div>
        <Label htmlFor={ids.title}>{tr("Judul")}</Label>
        <input id={ids.title} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={tr("Judul scene")} autoComplete="off" enterKeyHint="next" className={fieldClass} />
      </div>
      <div>
        <Label htmlFor={ids.summary}>{tr("Ringkasan")}</Label>
        <textarea
          id={ids.summary}
          value={summary}
          rows={2}
          onChange={(e) => setSummary(e.target.value)}
          placeholder={tr("Apa yang terjadi di scene ini?")}
          className={cn(fieldClass, "field-sizing-content min-h-[68px] resize-none py-2.5 leading-snug")}
        />
      </div>
      <div>
          <Label htmlFor={ids.location}>{tr("Lokasi")}</Label>
          <input id={ids.location} value={location} onChange={(e) => setLocation(e.target.value)} placeholder={tr("Kafe, kamar…")} autoComplete="off" className={fieldClass} />
      </div>
      <div>
          <Label htmlFor={ids.time}>{tr("Waktu cerita")}</Label>
          <input id={ids.time} type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} className={cn(fieldClass, "appearance-none px-3.5", !time && "text-muted-foreground")} />
      </div>
      <WeatherFields value={weather} onChange={setWeather} location={location} />
      <div ref={ownerRef}>
        <p id={ids.pov} className={labelClass}>{tr("Pemilik HP (HP siapa yang tampil)")}</p>
        <RadioGroup as="ul" aria-labelledby={ids.pov} className="divide-y overflow-hidden rounded-[10px] border border-edge bg-surface">
          {owners.map((o) => {
            const selected = o.id === pov;
            return (
              <li key={o.id ?? "auto"} role="none">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={o.hint ? `${o.name}. ${o.hint}` : o.name}
                  onClick={() => setPov(o.id)}
                  className="flex min-h-11 w-full items-center gap-3 px-3.5 py-2 text-left active:bg-accent"
                >
                  {o.avatar ?? <span aria-hidden className="size-[30px] shrink-0 rounded-full border border-dashed" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{o.name}</span>
                    {o.hint && <span className="block truncate text-caption text-muted-foreground">{o.hint}</span>}
                  </span>
                  {selected && <Check aria-hidden className="size-5 shrink-0 text-brand" />}
                </button>
              </li>
            );
          })}
        </RadioGroup>
      </div>
      {scene.blocks.length > 0 && (
        <div>
          <p className={labelClass}>{tr("Isi scene")}</p>
          <Suspense fallback={<div className="h-[22px]" />}>
            <SceneApps project={project} scene={scene} />
          </Suspense>
        </div>
      )}
      <SheetFooter>
        <Button size="lg" type="submit">
          {tr("Simpan")}
        </Button>
      </SheetFooter>
    </form>
  );
}

/** A scene's details in one place: title, summary, where and when, its weather, and whose phone it shows (`atOwner` opens it there). */
export function SceneInfoSheet({ open, onClose, project, scene, atOwner }: { open: boolean; onClose: () => void; project: Project; scene: Scene | undefined; atOwner?: boolean }) {
  return (
    <Sheet open={open && !!scene} onClose={onClose} title={tr("Info scene")} closeLabel={tr("Batal")}>
      {scene && <SceneInfoForm project={project} scene={scene} onClose={onClose} atOwner={atOwner} />}
    </Sheet>
  );
}
