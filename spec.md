# Messenger App

## Current State
New project. No existing backend or frontend code.

## Requested Changes (Diff)

### Add
- User authentication (login/signup with Internet Identity or username)
- Private 1-on-1 chat between users
- Group chat creation and management
- Real-time message sending and retrieval (polling)
- Conversation list sidebar showing all chats
- Message thread view with chat bubbles
- User presence / last seen
- Ability to create new conversations (search/select users)

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan
1. Backend (Motoko):
   - User registry: register/login, store display names, list all users
   - Conversations: create private or group conversation, list user's conversations
   - Messages: send message to a conversation, fetch messages for a conversation
   - Authorization: only participants can read/write to a conversation

2. Frontend (React):
   - Auth screen: login/signup flow
   - Main layout: sidebar (conversation list) + main panel (message thread)
   - Sidebar: list of conversations with last message preview
   - New conversation modal: search users, start private or group chat
   - Message thread: scrollable chat bubbles, input box, send button
   - Polling to refresh messages and conversation list
