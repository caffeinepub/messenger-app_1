import { useState } from "react";
import type { ConversationId, UserProfile } from "../backend.d";
import ConversationSidebar from "./ConversationSidebar";
import MessageThread from "./MessageThread";

interface MessengerLayoutProps {
  profile: UserProfile;
  selectedConversationId: ConversationId | null;
  onSelectConversation: (id: ConversationId | null) => void;
}

export default function MessengerLayout({
  profile,
  selectedConversationId,
  onSelectConversation,
}: MessengerLayoutProps) {
  const [mobileView, setMobileView] = useState<"sidebar" | "thread">("sidebar");

  const handleSelectConversation = (id: ConversationId) => {
    onSelectConversation(id);
    setMobileView("thread");
  };

  const handleBackToSidebar = () => {
    setMobileView("sidebar");
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-background">
      {/* Sidebar */}
      <div
        className={`
          flex-shrink-0 w-full md:w-80 lg:w-96 h-full
          ${mobileView === "sidebar" ? "flex" : "hidden md:flex"}
        `}
      >
        <ConversationSidebar
          profile={profile}
          selectedConversationId={selectedConversationId}
          onSelectConversation={handleSelectConversation}
        />
      </div>

      {/* Thread panel */}
      <div
        className={`
          flex-1 h-full min-w-0
          ${mobileView === "thread" ? "flex" : "hidden md:flex"}
        `}
      >
        <MessageThread
          conversationId={selectedConversationId}
          onBack={handleBackToSidebar}
        />
      </div>
    </div>
  );
}
