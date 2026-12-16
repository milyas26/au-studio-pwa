import { useWorkspaceStore } from "@/stores/workspace-store";
import type { ChatData } from "@/types/story";
import type { ConversationPlan } from "./chat-logic";

/** Changes a chat block's data (WhatsApp, iMessage, DM share one shape). */
export function updateChat(blockId: string, recipe: (d: ChatData) => void) {
  useWorkspaceStore.getState().updateBlock(blockId, (b) => {
    if ("messages" in b.data && "conversationId" in b.data) recipe(b.data as ChatData);
  });
}

/** Carries out planConversation's answer in the store. */
export function applyPlan(blockId: string, plan: ConversationPlan) {
  const s = useWorkspaceStore.getState();
  if (plan.kind === "use") {
    updateChat(blockId, (d) => void (d.conversationId = plan.id));
    if (plan.deleteId) s.deleteConversation(plan.deleteId);
  } else if (plan.kind === "update") {
    s.updateConversation(plan.id, (c) => {
      Object.assign(c, plan.patch);
      if (!plan.patch.isGroup) c.title = "";
    });
  } else if (plan.kind === "create") {
    const id = s.addConversation(plan.input);
    if (id) updateChat(blockId, (d) => void (d.conversationId = id));
  }
}
