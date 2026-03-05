import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LogOut,
  MessageCircle,
  MessageSquarePlus,
  Search,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Conversation, ConversationId, UserProfile } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useConversations } from "../hooks/useQueries";
import ConversationItem from "./ConversationItem";
import NewChatDialog from "./NewChatDialog";

interface ConversationSidebarProps {
  profile: UserProfile;
  selectedConversationId: ConversationId | null;
  onSelectConversation: (id: ConversationId) => void;
}

export default function ConversationSidebar({
  profile,
  selectedConversationId,
  onSelectConversation,
}: ConversationSidebarProps) {
  const [search, setSearch] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const { data: conversations, isLoading } = useConversations();
  const { clear } = useInternetIdentity();

  const filtered = useMemo(() => {
    if (!conversations) return [];
    if (!search.trim()) return conversations;
    const q = search.toLowerCase();
    return conversations.filter((c: Conversation) =>
      (c.name ?? "").toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const initials = profile.displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col h-full w-full glass-panel border-r border-border">
      {/* Header */}
      <div className="flex-shrink-0 px-4 pt-5 pb-3 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            <h1 className="font-display font-bold text-lg text-foreground tracking-tight">
              Messenger
            </h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 text-muted-foreground hover:text-destructive"
            onClick={clear}
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>

        {/* Profile strip */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-accent/40 mb-3">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarFallback
              className="text-xs font-bold"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.62 0.19 220), oklch(0.72 0.16 200))",
                color: "oklch(0.98 0.005 240)",
              }}
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-muted-foreground">You</p>
          </div>
        </div>

        {/* New Chat Button */}
        <Button
          onClick={() => setNewChatOpen(true)}
          className="w-full h-9 text-sm font-semibold gap-2"
          data-ocid="sidebar.new_chat_button"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Chat
        </Button>
      </div>

      {/* Search */}
      <div className="flex-shrink-0 px-3 py-2 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search conversations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-accent/30 border-transparent focus:border-ring"
          />
        </div>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1 scrollbar-thin">
        <div className="py-1" data-ocid="conversation.list">
          {isLoading ? (
            <div className="px-2 py-2 flex flex-col gap-1">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-3">
                  <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-16 px-6 text-center"
              data-ocid="conversation.empty_state"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
                style={{
                  background: "oklch(var(--accent))",
                }}
              >
                <Users className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">
                {search ? "No results found" : "No conversations yet"}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {search
                  ? "Try a different search term"
                  : "Start a new chat to connect with others"}
              </p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {filtered.map((conversation: Conversation, index: number) => (
                <motion.div
                  key={conversation.id.toString()}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04, duration: 0.2 }}
                  data-ocid={`conversation.item.${index + 1}`}
                >
                  <ConversationItem
                    conversation={conversation}
                    isSelected={
                      selectedConversationId?.toString() ===
                      conversation.id.toString()
                    }
                    onClick={() => onSelectConversation(conversation.id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-border">
        <p className="text-xs text-muted-foreground text-center">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Built with caffeine.ai
          </a>
        </p>
      </div>

      {/* New Chat Dialog */}
      <NewChatDialog
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        onConversationCreated={onSelectConversation}
      />
    </div>
  );
}
