import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowLeftRight, Plus, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { createId } from "@/lib/id";
import { timeBeforeBlock } from "@/lib/block-time";
import { addMinutes, nowStoryTime } from "@/lib/story-time";
import { getPovCharacterId } from "@/stores/selectors";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { ChatData, ConversationApp, Message, Project, StoryBlock } from "@/types/story";
import { goBack, whenSettled } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { TopBar } from "~/ui/top-bar";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { CHAT_APPS, GAPS, canReply, conversationName, defaultSender, newMessage, planConversation, removeMessage } from "./chat-logic";
import { applyPlan, updateChat } from "./chat-actions";
import { ChatBubbles, chatCanvas, messageSummary } from "./chat-bubbles";
import { AddSheet, GapSheet, MessageActions, MessageEditSheet, ParticipantsPanel, ParticipantsSheet, ReactionSheet, SenderSheet, SystemMessageSheet, TimeSheet } from "./chat-sheets";

type ChatBlock = Extract<StoryBlock, { data: ChatData }>;

/** Only one sheet at a time (Prinsip UX clean): which one, and for which message. */
type SheetState =
  | { kind: "actions" | "edit" | "time" | "react" | "sender"; messageId: string }
  | { kind: "add" | "gap" | "system" | "participants" | "character" }
  | null;

/**
 * Editor chat (Lite 15, Lite 16): the chat as bubbles, the way the app draws it, and a composer
 * above the keyboard. Messages are the same data the studio edits; fields Lite doesn't show
 * (status, effects, polls, Advanced) are never written, so they stay as the studio left them.
 */
export function ChatEditor({ project, sceneId, block, readOnly }: { project: Project; sceneId: string; block: ChatBlock; readOnly: boolean }) {
  const apps = CHAT_APPS[block.type] ?? ["whatsapp"];
  const conversation = project.conversations.find((c) => c.id === block.data.conversationId);
  const participants = conversation?.participantIds ?? [];
  const pov = getPovCharacterId(project, sceneId);
  const messages = block.data.messages;
  const ready = !!conversation && participants.length >= 2;

  const [sheet, setSheet] = useState<SheetState>(null);
  const [newApp, setNewApp] = useState<ConversationApp>(conversation && apps.includes(conversation.app) ? conversation.app : apps[0]);
  const [picked, setPicked] = useState<string | undefined>();
  const [text, setText] = useState("");
  const [replyToId, setReplyToId] = useState<string | undefined>();
  const [gap, setGap] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const sender = picked && participants.includes(picked) ? picked : defaultSender(participants, messages, pov);
  const replyTo = messages.find((m) => m.id === replyToId);
  const close = () => setSheet(null);
  /** Opens another sheet once the one closing has gone (one sheet at a time). */
  const then = (next: SheetState) => {
    setSheet(null);
    setTimeout(() => whenSettled(() => setSheet(next)), 0);
  };

  // A new message scrolls into view, above the composer.
  const count = messages.length;
  useEffect(() => {
    const root = document.scrollingElement ?? document.documentElement;
    root.scrollTo({ top: root.scrollHeight });
  }, [count]);

  const time = (extra = 0) => {
    const last = messages.at(-1);
    const start = last ? addMinutes(last.time, 1) : (timeBeforeBlock(project, block.id) ?? nowStoryTime());
    return addMinutes(start, gap + extra);
  };

  const push = (m: Partial<Message>) => {
    updateChat(block.id, (d) => void d.messages.push(newMessage({ id: createId("msg"), senderId: sender, time: time(), ...m })));
    setGap(0);
    setReplyToId(undefined);
    haptic("light");
  };

  const send = () => {
    const value = text.trim();
    if (!value || readOnly) return;
    push({ text: value, replyToId: replyTo?.id });
    setText("");
    // A chat of two takes turns, as in a real conversation: the chip is for when one person sends twice.
    if (participants.length === 2) setPicked(participants.find((p) => p !== sender));
    inputRef.current?.focus();
  };

  const swapSender = () => {
    const other = participants.find((p) => p !== sender);
    if (other) setPicked(other);
    haptic("light");
  };

  const remove = (id: string) => {
    const index = messages.findIndex((m) => m.id === id);
    const gone = messages[index];
    if (!gone) return;
    const repliers = messages.filter((m) => m.replyToId === id).map((m) => m.id);
    updateChat(block.id, (d) => void removeMessage(d.messages, id));
    haptic("warning");
    toast("Pesan dihapus", {
      duration: 5000,
      action: {
        label: "Urungkan",
        onClick: () =>
          updateChat(block.id, (d) => {
            d.messages.splice(Math.min(index, d.messages.length), 0, gone);
            for (const m of d.messages) if (repliers.includes(m.id)) m.replyToId = id;
          }),
      },
    });
  };

  /** Adds someone to the chat (a new chat starts with the phone owner and them) and makes them the sender. */
  const addParticipant = (characterId: string) => {
    if (participants.includes(characterId)) return setPicked(characterId);
    const live = useWorkspaceStore.getState().projects[project.id] ?? project;
    const livePov = getPovCharacterId(live, sceneId);
    const base = ready ? participants : livePov && livePov !== characterId ? [livePov] : [];
    applyPlan(block.id, planConversation(live, block.id, block.data.conversationId, { app: conversation?.app ?? newApp, participantIds: [...base, characterId] }));
    setPicked(characterId);
  };

  const others = project.characters.filter((c) => !participants.includes(c.id));
  const openAddPerson = () => setSheet(others.length ? { kind: "participants" } : { kind: "character" });
  const sheetMessage = sheet && "messageId" in sheet ? messages.find((m) => m.id === sheet.messageId) : undefined;
  const name = (id: string | undefined) => project.characters.find((c) => c.id === id)?.displayName ?? "Tanpa nama";

  return (
    <>
      <TopBar
        title={ready ? conversationName(project, conversation, pov) : "Peserta chat"}
        back="Scene"
        compactBack
        titleButton={ready && !readOnly ? { onClick: () => setSheet({ kind: "participants" }), label: `${conversationName(project, conversation, pov)}. Ketuk untuk atur peserta` } : undefined}
        action={
          <button type="button" onClick={goBack} className="min-h-11 rounded-lg px-3 text-[16px] font-semibold text-brand active:opacity-60">
            Selesai
          </button>
        }
      />
      {!ready ? (
        <main className="px-4 pt-2 pb-[calc(24px+var(--safe-bottom))]">
          <ParticipantsPanel
            project={project}
            apps={apps}
            app={newApp}
            onApp={setNewApp}
            pov={pov}
            readOnly={readOnly}
            onStart={addParticipant}
            onNewCharacter={() => setSheet({ kind: "character" })}
          />
        </main>
      ) : (
        <>
          <main
            className={cn("flex-1 pb-[calc(var(--composer,128px)+var(--keyboard))]", chatCanvas(conversation.app))}
            aria-label={`Pesan di ${conversationName(project, conversation, pov)}`}
          >
            <ChatBubbles
              project={project}
              conversation={conversation}
              messages={messages}
              pov={pov}
              onTap={readOnly ? undefined : (m) => setSheet({ kind: "actions", messageId: m.id })}
            />
          </main>
          {!readOnly && (
            <Composer
              participants={participants}
              sender={sender}
              name={name}
              text={text}
              setText={setText}
              inputRef={inputRef}
              onSend={send}
              onSwap={swapSender}
              onPick={setPicked}
              onAddPerson={openAddPerson}
              onPlus={() => setSheet({ kind: "add" })}
              replyTo={replyTo && { label: `${name(replyTo.senderId)}: ${messageSummary(replyTo)}`, clear: () => setReplyToId(undefined) }}
              gap={gap ? { label: GAPS.find((g) => g.minutes === gap)?.label ?? `${gap} menit`, clear: () => setGap(0) } : undefined}
            />
          )}
        </>
      )}

      <MessageActions
        open={sheet?.kind === "actions" && !!sheetMessage}
        onClose={close}
        message={sheetMessage}
        senderName={name(sheetMessage?.senderId)}
        canReply={!!conversation && canReply(conversation.app)}
        onEdit={() => sheetMessage && setSheet({ kind: "edit", messageId: sheetMessage.id })}
        onTime={() => sheetMessage && setSheet({ kind: "time", messageId: sheetMessage.id })}
        onReply={() => {
          if (!sheetMessage) return;
          setReplyToId(sheetMessage.id);
          inputRef.current?.focus();
        }}
        onReact={() => sheetMessage && setSheet({ kind: "react", messageId: sheetMessage.id })}
        onSender={() => sheetMessage && setSheet({ kind: "sender", messageId: sheetMessage.id })}
        onDelete={() => sheetMessage && remove(sheetMessage.id)}
      />
      <MessageEditSheet
        open={sheet?.kind === "edit" && !!sheetMessage}
        onClose={close}
        message={sheetMessage}
        onSave={(patch) => sheetMessage && updateChat(block.id, (d) => void Object.assign(d.messages.find((m) => m.id === sheetMessage.id) ?? {}, patch))}
      />
      <TimeSheet
        open={sheet?.kind === "time" && !!sheetMessage}
        onClose={close}
        value={sheetMessage?.time ?? ""}
        onSave={(t) => sheetMessage && updateChat(block.id, (d) => void Object.assign(d.messages.find((m) => m.id === sheetMessage.id) ?? {}, { time: t }))}
      />
      <ReactionSheet
        open={sheet?.kind === "react" && !!sheetMessage}
        onClose={close}
        project={project}
        message={sheetMessage}
        participants={participants}
        blockId={block.id}
      />
      <SenderSheet
        open={sheet?.kind === "sender" && !!sheetMessage}
        onClose={close}
        project={project}
        participants={participants}
        value={sheetMessage?.senderId}
        onPick={(id) => sheetMessage && updateChat(block.id, (d) => void Object.assign(d.messages.find((m) => m.id === sheetMessage.id) ?? {}, { senderId: id }))}
      />
      <AddSheet
        open={sheet?.kind === "add"}
        onClose={close}
        senderName={name(sender)}
        onPhoto={(assetId) => push({ kind: "image", attachmentAssetId: assetId })}
        onVoice={() => {
          push({ kind: "voice", durationSec: 15 });
          toast("Pesan suara 0:15 ditambahkan", { description: "Ketuk pesannya untuk mengubah durasi." });
        }}
        onGap={() => then({ kind: "gap" })}
        onSystem={() => then({ kind: "system" })}
      />
      <GapSheet open={sheet?.kind === "gap"} onClose={close} value={gap} onPick={setGap} />
      <SystemMessageSheet open={sheet?.kind === "system"} onClose={close} onSubmit={(value) => push({ kind: "system", text: value, senderId: pov ?? sender })} />
      <ParticipantsSheet
        open={sheet?.kind === "participants"}
        onClose={close}
        project={project}
        blockId={block.id}
        apps={apps}
        pov={pov}
        onAdded={setPicked}
        onNewCharacter={() => then({ kind: "character" })}
      />
      <CharacterSheet open={sheet?.kind === "character"} onClose={close} project={project} onSaved={addParticipant} />
    </>
  );
}

/** Sender chips, the text box and Kirim, fixed right above the keyboard. */
function Composer({
  participants,
  sender,
  name,
  text,
  setText,
  inputRef,
  onSend,
  onSwap,
  onPick,
  onAddPerson,
  onPlus,
  replyTo,
  gap,
}: {
  participants: string[];
  sender: string;
  name: (id: string) => string;
  text: string;
  setText: (v: string) => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onSend: () => void;
  onSwap: () => void;
  onPick: (id: string) => void;
  onAddPerson: () => void;
  onPlus: () => void;
  replyTo?: { label: string; clear: () => void };
  gap?: { label: string; clear: () => void };
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The list leaves room for the composer, whose height changes (reply bar, longer text).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--composer", `${el.offsetHeight + 12}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--composer");
    };
  }, []);
  /** Taps on the chips and Kirim keep the keyboard open (the text box keeps focus). */
  const keepFocus = (e: React.PointerEvent) => e.preventDefault();
  const pair = participants.length === 2;

  return (
    <div
      ref={ref}
      className="fixed inset-x-0 z-20 border-t bg-background/95 backdrop-blur-md"
      style={{ bottom: "var(--keyboard)", paddingBottom: "max(8px, calc(var(--safe-bottom) - var(--keyboard)))" }}
    >
      {(replyTo || gap) && (
        <div className="flex flex-col gap-1 px-3 pt-2">
          {replyTo && <Note label={`Membalas ${replyTo.label}`} onClear={replyTo.clear} clearLabel="Batal membalas" />}
          {gap && <Note label={`Jeda ${gap.label} sebelum pesan berikutnya`} onClear={gap.clear} clearLabel="Hapus jeda" />}
        </div>
      )}
      <div role={pair ? undefined : "radiogroup"} aria-label={pair ? undefined : "Pengirim"} className="flex items-center gap-1.5 overflow-x-auto px-3 pt-2 [scrollbar-width:none]">
        {pair ? (
          <button
            type="button"
            onPointerDown={keepFocus}
            onClick={onSwap}
            aria-label={`Pengirim: ${name(sender)}. Ketuk untuk ganti ke ${name(participants.find((p) => p !== sender) ?? "")}`}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-soft px-3.5 text-[15px] font-semibold text-brand active:brightness-95"
          >
            <span className="font-normal text-muted-foreground">Sebagai</span> <span className="max-w-40 truncate">{name(sender)}</span>
            <ArrowLeftRight aria-hidden className="size-4" />
          </button>
        ) : (
          participants.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={id === sender}
              onPointerDown={keepFocus}
              onClick={() => onPick(id)}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-3.5 text-[15px] font-medium",
                id === sender ? "bg-brand text-brand-foreground" : "bg-secondary text-foreground",
              )}
            >
              <span className="block max-w-36 truncate">{name(id)}</span>
            </button>
          ))
        )}
        <button
          type="button"
          onClick={onAddPerson}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[15px] font-medium text-brand active:bg-accent"
        >
          <UserPlus aria-hidden className="size-4" /> Peserta
        </button>
      </div>
      <div className="flex items-end gap-1.5 px-2 pt-1.5">
        <button type="button" onClick={onPlus} aria-label="Tambah foto, pesan suara, jeda, atau pesan sistem" className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent">
          <Plus aria-hidden className="size-6" />
        </button>
        <label className="sr-only" htmlFor="chat-composer">
          Pesan dari {name(sender)}
        </label>
        <textarea
          ref={inputRef}
          id="chat-composer"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Pesan dari ${name(sender)}`}
          enterKeyHint="send"
          onKeyDown={(e) => {
            // A hardware keyboard sends with Enter (Shift+Enter: new line). The phone keyboard's Enter adds a line.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) {
              e.preventDefault();
              onSend();
            }
          }}
          className="lite-autosize max-h-32 min-h-11 flex-1 resize-none rounded-[22px] border bg-surface px-4 py-2.5 text-[16px] leading-snug outline-none focus:border-brand"
        />
        <button
          type="button"
          onPointerDown={keepFocus}
          onClick={onSend}
          disabled={!text.trim()}
          aria-label="Kirim"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground disabled:opacity-40"
        >
          <ArrowUp aria-hidden className="size-5" strokeWidth={2.6} />
        </button>
      </div>
    </div>
  );
}

function Note({ label, onClear, clearLabel }: { label: string; onClear: () => void; clearLabel: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-secondary py-1 pr-1 pl-3 text-[14px]">
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={onClear} aria-label={clearLabel} className="flex size-9 shrink-0 items-center justify-center rounded-full active:bg-accent">
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
