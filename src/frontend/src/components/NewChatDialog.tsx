import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Principal } from "@icp-sdk/core/principal";
import { Loader2, Search, User, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ConversationId } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { usePrincipalDirectory } from "../hooks/usePrincipalDirectory";
import { useConversations, useCreateConversation } from "../hooks/useQueries";

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConversationCreated: (id: ConversationId) => void;
}

interface KnownUser {
  principal: Principal;
  displayName: string;
}

export default function NewChatDialog({
  open,
  onOpenChange,
  onConversationCreated,
}: NewChatDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedPrincipals, setSelectedPrincipals] = useState<Set<string>>(
    new Set(),
  );
  const [groupName, setGroupName] = useState("");
  const { identity } = useInternetIdentity();
  const { data: conversations } = useConversations();
  const { getDirectory } = usePrincipalDirectory();
  const createConversation = useCreateConversation();

  const myPrincipal = identity?.getPrincipal().toString();

  // Build user list from known participants in conversations
  const knownUsers = useMemo<KnownUser[]>(() => {
    if (!conversations) return [];
    const dir = getDirectory();
    const result: KnownUser[] = [];
    const seen = new Set<string>();

    for (const conv of conversations) {
      for (const participant of conv.participants) {
        const key = participant.toString();
        if (key === myPrincipal || seen.has(key)) continue;
        seen.add(key);
        const name = dir.get(key);
        if (name) {
          result.push({ principal: participant, displayName: name });
        }
      }
    }
    return result;
  }, [conversations, getDirectory, myPrincipal]);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return knownUsers;
    const q = search.toLowerCase();
    return knownUsers.filter((u) => u.displayName.toLowerCase().includes(q));
  }, [knownUsers, search]);

  const isMultiple = selectedPrincipals.size > 1;
  const canSubmit =
    selectedPrincipals.size > 0 && (!isMultiple || groupName.trim().length > 0);

  const toggleUser = (principal: Principal) => {
    const key = principal.toString();
    setSelectedPrincipals((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleClose = () => {
    setSearch("");
    setSelectedPrincipals(new Set());
    setGroupName("");
    onOpenChange(false);
  };

  const handleCreate = async () => {
    const selected = knownUsers.filter((u) =>
      selectedPrincipals.has(u.principal.toString()),
    );
    const participants = selected.map((u) => u.principal);
    const name = isMultiple ? groupName.trim() : null;

    try {
      const id = await createConversation.mutateAsync({ name, participants });
      toast.success(isMultiple ? `Group "${name}" created!` : "Chat started!");
      handleClose();
      onConversationCreated(id);
    } catch {
      toast.error("Failed to create conversation. Please try again.");
    }
  };

  const selectedUsers = knownUsers.filter((u) =>
    selectedPrincipals.has(u.principal.toString()),
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-md gap-0 p-0 overflow-hidden"
        data-ocid="new_chat.dialog"
      >
        <DialogHeader className="px-5 pt-5 pb-4 border-b border-border">
          <DialogTitle className="font-display font-bold text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            New Conversation
          </DialogTitle>
        </DialogHeader>

        <div className="px-4 pt-4 pb-2">
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search people…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-9 text-sm"
              data-ocid="new_chat.search_input"
            />
          </div>

          {/* Selected users chips */}
          <AnimatePresence>
            {selectedUsers.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap gap-1.5 mb-3 overflow-hidden"
              >
                {selectedUsers.map((u) => (
                  <Badge
                    key={u.principal.toString()}
                    variant="secondary"
                    className="gap-1 cursor-pointer hover:bg-destructive/20 transition-colors text-xs py-0.5"
                    onClick={() => toggleUser(u.principal)}
                  >
                    {u.displayName}
                    <span className="text-muted-foreground hover:text-destructive">
                      ×
                    </span>
                  </Badge>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Group name */}
          <AnimatePresence>
            {isMultiple && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-3 overflow-hidden"
              >
                <Label
                  htmlFor="groupName"
                  className="text-xs font-medium mb-1.5 block text-muted-foreground"
                >
                  Group name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="groupName"
                  placeholder="e.g. Project Team, Family, Friends"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="h-9 text-sm"
                  data-ocid="new_chat.group_name_input"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User list */}
        <ScrollArea className="max-h-56 px-2 scrollbar-thin">
          {knownUsers.length === 0 ? (
            <div className="flex flex-col items-center py-8 px-4 text-center">
              <User className="w-8 h-8 text-muted-foreground mb-2 opacity-50" />
              <p className="text-sm text-muted-foreground">
                No other users found yet
              </p>
              <p className="text-xs text-muted-foreground mt-1 opacity-70">
                Users appear here once they join Messenger
              </p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted-foreground">No results</p>
            </div>
          ) : (
            <div className="pb-2">
              {filteredUsers.map((user) => {
                const key = user.principal.toString();
                const isChecked = selectedPrincipals.has(key);
                const initials = user.displayName
                  .split(" ")
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                let hue = 0;
                for (let i = 0; i < user.displayName.length; i++) {
                  hue = user.displayName.charCodeAt(i) + ((hue << 5) - hue);
                }
                hue = Math.abs(hue) % 360;

                return (
                  <button
                    type="button"
                    key={key}
                    onClick={() => toggleUser(user.principal)}
                    className={`
                      w-full flex items-center gap-3 px-2 py-2.5 rounded-xl
                      transition-colors duration-100 text-left
                      ${isChecked ? "bg-primary/10" : "hover:bg-accent/60"}
                    `}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() => toggleUser(user.principal)}
                      className="flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <Avatar className="w-8 h-8 flex-shrink-0">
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
                    <span className="text-sm font-medium text-foreground">
                      {user.displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="px-4 py-3 border-t border-border gap-2 flex-row justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClose}
            data-ocid="new_chat.cancel_button"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={() => void handleCreate()}
            disabled={!canSubmit || createConversation.isPending}
            className="font-semibold"
            data-ocid="new_chat.submit_button"
          >
            {createConversation.isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Creating…
              </>
            ) : (
              `Start ${isMultiple ? "Group" : "Chat"}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
