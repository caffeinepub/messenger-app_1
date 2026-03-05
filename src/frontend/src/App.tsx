import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import type { ConversationId } from "./backend.d";
import AuthScreen from "./components/AuthScreen";
import MessengerLayout from "./components/MessengerLayout";
import { useActor } from "./hooks/useActor";
import { useCallerProfile } from "./hooks/useQueries";

export default function App() {
  const { isFetching: actorLoading } = useActor();
  const { data: profile, isLoading: profileLoading } = useCallerProfile();
  const [selectedConversationId, setSelectedConversationId] =
    useState<ConversationId | null>(null);

  const isLoading = actorLoading || profileLoading;

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground text-sm font-medium">
            Loading Messenger…
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <AuthScreen />
        <Toaster />
      </>
    );
  }

  return (
    <>
      <MessengerLayout
        profile={profile}
        selectedConversationId={selectedConversationId}
        onSelectConversation={setSelectedConversationId}
      />
      <Toaster />
    </>
  );
}
