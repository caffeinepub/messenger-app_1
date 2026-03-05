import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Loader2, MessageSquare, Send, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { ConversationId, Message } from "../backend.d";
import { useConversationName } from "../hooks/useConversationName";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { usePrincipalDirectory } from "../hooks/usePrincipalDirectory";
import {
  useConversations,
  useMessages,
  useSendMessage,
} from "../hooks/useQueries";

interface MessageThreadProps {
  conversationId: ConversationId | null;
  onBack: () => void;
}

function formatTime(timestamp: bigint): string {
  const ms = Number(timestamp / BigInt(1_000_000));
  const date = new Date(ms);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MessageBubble({
  message,
  isMine,
  senderName,
  showSender,
}: {
  message: Message;
  isMine: boolean;
  senderName: string;
  showSender: boolean;
}) {
  const initials = senderName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  let hue = 0;
  for (let i = 0; i < senderName.length; i++) {
    hue = senderName.charCodeAt(i) + ((hue << 5) - hue);
  }
  hue = Math.abs(hue) % 360;

  return (
    <div
      className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isMine && (
        <div className="flex-shrink-0 mb-1">
          {showSender ? (
            <Avatar className="w-7 h-7">
              <AvatarFallback
                className="text-xs font-bold"
                style={{
                  background: `linear-gradient(135deg, oklch(0.55 0.18 ${hue}), oklch(0.65 0.15 ${(hue + 30) % 360}))`,
                  color: "oklch(0.98 0.005 240)",
                  fontSize: "10px",
                }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="w-7" />
          )}
        </div>
      )}

      <div
        className={`flex flex-col max-w-[72%] gap-1 ${isMine ? "items-end" : "items-start"}`}
      >
        {showSender && !isMine && (
          <span
            className="text-xs font-semibold px-1 text-muted-foreground"
            style={{ color: `oklch(0.65 0.12 ${hue})` }}
          >
            {senderName}
          </span>
        )}
        <div
          className={`
            px-3.5 py-2.5 text-sm leading-relaxed
            ${
              isMine
                ? "bubble-sent rounded-2xl rounded-br-sm"
                : "bubble-received rounded-2xl rounded-bl-sm"
            }
          `}
          style={{
            boxShadow: isMine
              ? "0 2px 8px oklch(0.62 0.19 220 / 0.25)"
              : "0 1px 4px oklch(0 0 0 / 0.15)",
          }}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span className="text-[10px] text-muted-foreground px-1">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}

function ConversationHeader({
  conversationId,
  onBack,
}: {
  conversationId: ConversationId;
  onBack: () => void;
}) {
  const { data: conversations } = useConversations();
  const conversation = useMemo(
    () =>
      conversations?.find((c) => c.id.toString() === conversationId.toString()),
    [conversations, conversationId],
  );
  const { name } = useConversationName(
    conversation ?? { id: conversationId, participants: [] },
  );
  const isGroup = (conversation?.participants.length ?? 0) > 2;
  const participantCount = conversation?.participants.length ?? 0;

  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card/50 backdrop-blur-sm">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden flex-shrink-0 w-8 h-8"
        onClick={onBack}
      >
        <ArrowLeft className="w-4 h-4" />
      </Button>

      <div
        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.62 0.19 220), oklch(0.72 0.16 200))",
        }}
      >
        {isGroup ? (
          <Users className="w-4 h-4 text-white" />
        ) : (
          <span className="text-white text-xs font-bold">
            {name
              .split(" ")
              .map((w: string) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h2 className="font-display font-semibold text-sm text-foreground truncate">
          {name}
        </h2>
        {isGroup && (
          <p className="text-xs text-muted-foreground">
            {participantCount} members
          </p>
        )}
      </div>
    </div>
  );
}

export default function MessageThread({
  conversationId,
  onBack,
}: MessageThreadProps) {
  const [inputValue, setInputValue] = useState("");
  const { data: messages, isLoading } = useMessages(conversationId);
  const sendMessage = useSendMessage();
  const { identity } = useInternetIdentity();
  const { getDisplayName } = usePrincipalDirectory();
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const myPrincipal = identity?.getPrincipal().toString();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });

  const getSenderName = (msg: Message): string => {
    const key = msg.sender.toString();
    if (key === myPrincipal) return "You";
    const cached = getDisplayName(msg.sender);
    if (cached) return cached;
    return `User ${key.slice(0, 6)}…`;
  };

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || !conversationId) return;
    setInputValue("");
    try {
      await sendMessage.mutateAsync({ conversationId, content });
    } catch {
      toast.error("Failed to send message");
      setInputValue(content);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  // Group messages to show sender name only at group changes
  const processedMessages = useMemo<
    Array<{ message: Message; showSender: boolean; isMine: boolean }>
  >(() => {
    if (!messages) return [];
    return messages.map((msg, i) => {
      const isMine = msg.sender.toString() === myPrincipal;
      const prevMsg = i > 0 ? messages[i - 1] : null;
      const showSender =
        !isMine &&
        (!prevMsg || prevMsg.sender.toString() !== msg.sender.toString());
      return { message: msg, showSender, isMine };
    });
  }, [messages, myPrincipal]);

  if (!conversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background h-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center gap-4 text-center px-8"
        >
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.18 0.03 250), oklch(0.22 0.04 250))",
              boxShadow: "0 8px 32px oklch(0 0 0 / 0.3)",
            }}
          >
            <MessageSquare className="w-10 h-10 text-primary opacity-80" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl text-foreground">
              Select a conversation
            </h2>
            <p className="text-muted-foreground text-sm mt-1">
              Choose a conversation from the sidebar or start a new one
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 flex flex-col h-full bg-background"
      data-ocid="thread.panel"
    >
      {/* Header */}
      <ConversationHeader conversationId={conversationId} onBack={onBack} />

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto py-4 px-4 scrollbar-thin"
        data-ocid="thread.list"
      >
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
              >
                <Skeleton
                  className={`h-10 rounded-2xl ${i % 2 === 0 ? "w-48" : "w-64"}`}
                />
              </div>
            ))}
          </div>
        ) : processedMessages.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center h-full py-16"
            data-ocid="thread.empty_state"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
              style={{ background: "oklch(var(--accent))" }}
            >
              <MessageSquare className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">
              No messages yet
            </p>
            <p className="text-xs text-muted-foreground">
              Say hello and start the conversation!
            </p>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {processedMessages.map(
                ({ message, showSender, isMine }, index) => (
                  <motion.div
                    key={`${message.sender.toString()}-${message.timestamp.toString()}`}
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    data-ocid={`thread.item.${index + 1}`}
                  >
                    <MessageBubble
                      message={message}
                      isMine={isMine}
                      senderName={getSenderName(message)}
                      showSender={showSender}
                    />
                  </motion.div>
                ),
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-border bg-card/30 backdrop-blur-sm">
        <div className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            placeholder="Type a message…"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sendMessage.isPending}
            rows={1}
            className="flex-1 resize-none min-h-[40px] max-h-32 text-sm py-2.5 px-3 rounded-xl scrollbar-hide"
            style={{
              height: "auto",
              overflow: inputValue.split("\n").length > 3 ? "auto" : "hidden",
            }}
            data-ocid="thread.message_input"
          />
          <Button
            onClick={() => void handleSend()}
            disabled={
              !inputValue.trim() || sendMessage.isPending || !conversationId
            }
            size="icon"
            className="flex-shrink-0 w-10 h-10 rounded-xl"
            data-ocid="thread.send_button"
          >
            {sendMessage.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 pl-1 opacity-60">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
