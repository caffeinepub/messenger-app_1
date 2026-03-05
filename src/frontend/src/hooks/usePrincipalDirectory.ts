import type { Principal } from "@icp-sdk/core/principal";
import { useCallback, useEffect, useRef } from "react";
import { useActor } from "./useActor";
import { useInternetIdentity } from "./useInternetIdentity";
import { useConversations } from "./useQueries";

// Module-level cache so it persists across component unmounts
const principalToDisplayName = new Map<string, string>();

/**
 * Maintains a local directory of Principal -> displayName mappings.
 * Builds it by fetching user profiles from conversation participants.
 */
export function usePrincipalDirectory() {
  const { data: conversations } = useConversations();
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const fetchedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!actor || !conversations) return;

    const myPrincipal = identity?.getPrincipal().toString();

    const toFetch = conversations
      .flatMap((c) => c.participants)
      .filter((p) => {
        const key = p.toString();
        return key !== myPrincipal && !fetchedRef.current.has(key);
      });

    if (toFetch.length === 0) return;

    const unique = Array.from(
      new Map(toFetch.map((p) => [p.toString(), p])).values(),
    );

    void Promise.all(
      unique.map(async (p) => {
        const key = p.toString();
        fetchedRef.current.add(key);
        try {
          const profile = await actor.getUserProfile(p);
          if (profile) {
            principalToDisplayName.set(key, profile.displayName);
          }
        } catch {
          // ignore
        }
      }),
    );
  }, [conversations, actor, identity]);

  const getDisplayName = useCallback((principal: Principal): string | null => {
    return principalToDisplayName.get(principal.toString()) ?? null;
  }, []);

  const getAllKnown = useCallback((): Array<{
    principal: Principal;
    displayName: string;
  }> => {
    return Array.from(principalToDisplayName.entries()).map(
      ([key, displayName]) => ({
        principal: { toString: () => key } as unknown as Principal,
        displayName,
      }),
    );
  }, []);

  const getDirectory = useCallback(() => principalToDisplayName, []);

  return { getDisplayName, getAllKnown, getDirectory };
}
