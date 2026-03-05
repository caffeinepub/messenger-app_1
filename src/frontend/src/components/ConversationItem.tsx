import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useMemo } from "react";
import type { Conversation } from "../backend.d";
import { useConversationName } from "../hooks/useConversationName";
import { useMessages } from "../hooks/useQueries";

interface ConversationItemProps {
  conversation: Conversation;
  isSelected: boolean;
  onClick: () => void;
}

export default function ConversationItem({
  conversation,
  isSelected,
  onClick,
}: ConversationItemProps) {
  const { data: messages } = useMessages(conversation.id);
  const { name } = useConversationName(conversation);

  const lastMessage = useMemo(() => {
    if (!messages || messages.length === 0) return "No messages yet";
    const last = messages[messages.length - 1];
    return last.content.length > 50
      ? `${last.content.slice(0, 50)}…`
      : last.content;
  }, [messages]);

  const initials = name
    .split(" ")
    .map((w: string) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Generate a deterministic hue from name for avatar color
  const hue = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % 360;
  }, [name]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        w-full flex items-center gap-3 px-3 py-3 mx-1 rounded-xl text-left
        transition-all duration-150 outline-none
        focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1
        ${
          isSelected
            ? "bg-primary/15 text-foreground"
            : "hover:bg-accent/60 text-foreground"
        }
      `}
    >
      <Avatar className="w-10 h-10 flex-shrink-0">
        <AvatarFallback
          className="text-xs font-bold"
          style={{
            background: `linear-gradient(135deg, oklch(0.55 0.18 ${hue}), oklch(0.65 0.15 ${(hue + 30) % 360}))`,
            color: "oklch(0.98 0.005 240)",
          }}
        >
          {initials}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <p
            className={`text-sm font-semibold truncate ${
              isSelected ? "text-primary" : "text-foreground"
            }`}
          >
            {name}
          </p>
          {conversation.participants.length > 2 && (
            <span className="text-xs text-muted-foreground flex-shrink-0">
              {conversation.participants.length} members
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {lastMessage}
        </p>
      </div>
    </button>
  );
}
