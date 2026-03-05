import Map "mo:core/Map";
import Array "mo:core/Array";
import Set "mo:core/Set";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  public type UserProfile = {
    displayName : Text;
  };

  module UserProfile {
    public func compare(userProfile1 : UserProfile, userProfile2 : UserProfile) : Order.Order {
      Text.compare(userProfile1.displayName, userProfile2.displayName);
    };
  };

  public type ConversationId = Nat;

  public type Conversation = {
    id : ConversationId;
    name : ?Text;
    participants : [Principal];
  };

  module Conversation {
    public func compare(conversation1 : Conversation, conversation2 : Conversation) : Order.Order {
      Nat.compare(conversation1.id, conversation2.id);
    };
  };

  public type Message = {
    sender : Principal;
    content : Text;
    timestamp : Time.Time;
  };

  module Message {
    public func compare(message1 : Message, message2 : Message) : Order.Order {
      Int.compare(message1.timestamp, message2.timestamp);
    };
  };

  type StoredConversation = {
    id : ConversationId;
    name : ?Text;
    participants : Set.Set<Principal>;
  };

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  let userProfiles = Map.empty<Principal, UserProfile>();
  let conversations = Map.empty<ConversationId, StoredConversation>();
  let messages = Map.empty<ConversationId, [Message]>();
  var nextConversationId : ConversationId = 0;

  public shared ({ caller }) func register(displayName : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can register");
    };
    if (userProfiles.containsKey(caller)) {
      Runtime.trap("User already registered");
    };
    userProfiles.add(caller, { displayName });
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can perform this action");
    };
    userProfiles.get(caller);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public query ({ caller }) func listAllUsers() : async [UserProfile] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can list all users");
    };
    userProfiles.values().toArray().sort();
  };

  public shared ({ caller }) func createConversation(name : ?Text, participants : [Principal]) : async ConversationId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create conversations");
    };

    let participantSet = Set.fromIter(participants.values());

    if (not (participantSet.contains(caller))) {
      Runtime.trap("Caller must be a participant");
    };

    let id = nextConversationId;
    nextConversationId += 1;

    let participantsCopy = Set.empty<Principal>();
    participantsCopy.addAll(participantSet.values());

    let conversation : StoredConversation = {
      id;
      name;
      participants = participantsCopy;
    };
    conversations.add(id, conversation);
    messages.add(id, []);
    id;
  };

  public query ({ caller }) func getConversations() : async [Conversation] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can list conversations");
    };

    let userConversations = conversations.values().filter(func(conv : StoredConversation) : Bool {
      conv.participants.contains(caller)
    }).toArray().map(func(stored : StoredConversation) : Conversation {
      {
        stored with
        participants = stored.participants.toArray();
      };
    }).sort();

    userConversations;
  };

  public shared ({ caller }) func sendMessage(conversationId : ConversationId, content : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send messages");
    };

    switch (conversations.get(conversationId)) {
      case (null) { Runtime.trap("Conversation does not exist") };
      case (?conversation) {
        if (not conversation.participants.contains(caller)) {
          Runtime.trap("Unauthorized: Caller is not a participant of this conversation");
        };

        let message = {
          sender = caller;
          content;
          timestamp = Time.now();
        };

        let updatedMessages = switch (messages.get(conversationId)) {
          case (null) { [message] };
          case (?existingMessages) {
            existingMessages.concat([message]);
          };
        };
        messages.add(conversationId, updatedMessages);
      };
    };
  };

  public query ({ caller }) func getMessages(conversationId : ConversationId) : async [Message] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can read messages");
    };

    switch (conversations.get(conversationId)) {
      case (null) { Runtime.trap("Conversation does not exist") };
      case (?conversation) {
        if (not conversation.participants.contains(caller)) {
          Runtime.trap("Unauthorized: Caller is not a participant of this conversation");
        };

        switch (messages.get(conversationId)) {
          case (null) { [] };
          case (?msgs) { msgs.sort() };
        };
      };
    };
  };
};
