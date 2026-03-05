import { useEffect, useState } from "react";
import type { Conversation } from "../backend.d";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";
import { usePrincipalDirectory } from "./usePrincipalDirectory";

/**
 * Resolves a human-readable name for a conversation.
 * For group chats: uses the group name.
 * For 1-on-1: resolves the other participant's display name.
 */
export function useConversationName(conversation: Conversation) {
  const { identity } = useInternetIdentity();
  const { actor } = useActor();
  const { getDisplayName } = usePrincipalDirectory();
  const [resolvedName, setResolvedName] = useState<string>(
    conversation.name ?? "Chat",
  );

  useEffect(() => {
    if (conversation.name) {
      setResolvedName(conversation.name);
      return;
    }

    // For 1-on-1 conversations: find the other participant
    const myPrincipal = identity?.getPrincipal().toString();
    const others = conversation.participants.filter(
      (p) => p.toString() !== myPrincipal,
    );

    if (others.length === 0) {
      setResolvedName("Just me");
      return;
    }

    // Try to get from directory cache first
    const first = others[0];
    const cached = getDisplayName(first);
    if (cached) {
      const name =
        others.length === 1
          ? cached
          : `${cached} + ${others.length - 1} others`;
      setResolvedName(name);
      return;
    }

    // Fetch from backend
    if (!actor) return;
    actor
      .getUserProfile(first)
      .then((profile) => {
        if (profile) {
          const name =
            others.length === 1
              ? profile.displayName
              : `${profile.displayName} + ${others.length - 1} others`;
          setResolvedName(name);
        } else {
          setResolvedName(`User ${first.toString().slice(0, 8)}…`);
        }
      })
      .catch(() => {
        setResolvedName(`User ${first.toString().slice(0, 8)}…`);
      });
  }, [conversation, identity, actor, getDisplayName]);

  return { name: resolvedName };
}
