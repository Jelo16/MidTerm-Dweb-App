import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  MessageSquare,
  Send,
  Plus,
  Users,
  User as UserIcon,
  Paperclip,
  FileIcon,
  Download,
  ArrowLeft,
  Search,
  Loader2,
  ImageIcon,
} from "lucide-react";
import { format } from "date-fns";

type ChatUser = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
};

type RoomParticipant = ChatUser;

type ChatMessageType = {
  id: number;
  roomId: number;
  senderId: string;
  content: string | null;
  fileName: string | null;
  fileUrl: string | null;
  fileType: string | null;
  fileSize: number | null;
  createdAt: string;
  senderName: string;
  senderAvatar: string | null;
};

type ChatRoomType = {
  id: number;
  name: string | null;
  type: string;
  createdBy: string;
  createdAt: string;
  participants: RoomParticipant[];
  lastMessage: ChatMessageType | null;
};

function getInitials(firstName?: string | null, lastName?: string | null) {
  return `${(firstName || "")[0] || ""}${(lastName || "")[0] || ""}`.toUpperCase() || "?";
}

function getRoomDisplayName(room: ChatRoomType, currentUserId: string) {
  if (room.type === "group") return room.name || "Group Chat";
  const other = room.participants.find((p) => p.id !== currentUserId);
  if (other) return `${other.firstName || ""} ${other.lastName || ""}`.trim() || "User";
  return "Direct Message";
}

function getRoomAvatar(room: ChatRoomType, currentUserId: string) {
  if (room.type === "direct") {
    const other = room.participants.find((p) => p.id !== currentUserId);
    return other?.profileImageUrl || null;
  }
  return null;
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageFile(fileType: string | null) {
  return fileType?.startsWith("image/") || false;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const currentUserId = user?.id || "";
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<ChatRoomType[]>({
    queryKey: ["/api/messages/rooms"],
    refetchInterval: 5000,
  });

  const { data: messages = [], isLoading: messagesLoading } = useQuery<ChatMessageType[]>({
    queryKey: ["/api/messages/rooms", selectedRoomId],
    enabled: !!selectedRoomId,
    refetchInterval: 3000,
  });

  const sendMessage = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", `/api/messages/rooms/${selectedRoomId}`, { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/rooms", selectedRoomId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages/rooms"] });
      setMessageInput("");
    },
    onError: (err: Error) => toast({ title: "Failed to send", description: err.message, variant: "destructive" }),
  });

  const sendFile = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/messages/rooms/${selectedRoomId}/file`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/rooms", selectedRoomId] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages/rooms"] });
    },
    onError: (err: Error) => toast({ title: "Upload failed", description: err.message, variant: "destructive" }),
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!messageInput.trim() || !selectedRoomId) return;
    sendMessage.mutate(messageInput.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) sendFile.mutate(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selectRoom = (roomId: number) => {
    setSelectedRoomId(roomId);
    setShowMobileChat(true);
  };

  const filteredRooms = rooms.filter((room) => {
    if (!searchFilter) return true;
    const name = getRoomDisplayName(room, currentUserId);
    return name.toLowerCase().includes(searchFilter.toLowerCase());
  });

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  return (
    <div className="h-[calc(100vh-4rem)]" data-testid="page-messages">
      <div className="flex h-full gap-4">
        {/* Sidebar - conversation list */}
        <div className={`w-full md:w-80 lg:w-96 flex-shrink-0 flex flex-col ${showMobileChat ? "hidden md:flex" : "flex"}`}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h1 className="text-2xl font-bold" data-testid="text-messages-title">Messages</h1>
            <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
              <DialogTrigger asChild>
                <Button size="icon" variant="outline" data-testid="button-new-chat">
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Conversation</DialogTitle>
                </DialogHeader>
                <NewChatDialog
                  currentUserId={currentUserId}
                  onCreated={(room) => {
                    setShowNewChat(false);
                    setSelectedRoomId(room.id);
                    setShowMobileChat(true);
                    queryClient.invalidateQueries({ queryKey: ["/api/messages/rooms"] });
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              className="pl-9"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              data-testid="input-search-conversations"
            />
          </div>

          <ScrollArea className="flex-1">
            {roomsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground font-medium" data-testid="text-no-conversations">No conversations yet</p>
                <p className="text-sm text-muted-foreground/70 mt-1">Start a new chat to get going</p>
              </div>
            ) : (
              <div className="space-y-1">
                {filteredRooms.map((room) => (
                  <div
                    key={room.id}
                    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                      selectedRoomId === room.id
                        ? "bg-primary/10 border border-primary/20"
                        : "hover-elevate"
                    }`}
                    onClick={() => selectRoom(room.id)}
                    data-testid={`room-item-${room.id}`}
                  >
                    <Avatar className="w-10 h-10 flex-shrink-0">
                      <AvatarImage src={getRoomAvatar(room, currentUserId) || undefined} />
                      <AvatarFallback className={room.type === "group" ? "bg-primary/10 text-primary" : ""}>
                        {room.type === "group" ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          getInitials(
                            room.participants.find((p) => p.id !== currentUserId)?.firstName,
                            room.participants.find((p) => p.id !== currentUserId)?.lastName
                          )
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-medium text-sm truncate">{getRoomDisplayName(room, currentUserId)}</p>
                        {room.type === "group" && (
                          <Badge variant="secondary" className="text-[10px] flex-shrink-0">
                            {room.participants.length}
                          </Badge>
                        )}
                      </div>
                      {room.lastMessage && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {room.lastMessage.fileName
                            ? `Sent a file: ${room.lastMessage.fileName}`
                            : room.lastMessage.content || ""}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Main chat area */}
        <div className={`flex-1 flex flex-col min-w-0 ${!showMobileChat ? "hidden md:flex" : "flex"}`}>
          {selectedRoom ? (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 pb-3 border-b mb-3">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setShowMobileChat(false)}
                  data-testid="button-back-messages"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <Avatar className="w-9 h-9">
                  <AvatarImage src={getRoomAvatar(selectedRoom, currentUserId) || undefined} />
                  <AvatarFallback className={selectedRoom.type === "group" ? "bg-primary/10 text-primary" : ""}>
                    {selectedRoom.type === "group" ? (
                      <Users className="w-4 h-4" />
                    ) : (
                      getInitials(
                        selectedRoom.participants.find((p) => p.id !== currentUserId)?.firstName,
                        selectedRoom.participants.find((p) => p.id !== currentUserId)?.lastName
                      )
                    )}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-sm" data-testid="text-chat-room-name">
                    {getRoomDisplayName(selectedRoom, currentUserId)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedRoom.type === "group"
                      ? `${selectedRoom.participants.length} members`
                      : "Direct message"}
                  </p>
                </div>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 pr-2">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare className="w-10 h-10 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="text-sm text-muted-foreground">No messages yet. Say hello!</p>
                  </div>
                ) : (
                  <div className="space-y-3 pb-2">
                    {messages.map((msg) => {
                      const isMe = msg.senderId === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-2 ${isMe ? "flex-row-reverse" : ""}`}
                          data-testid={`message-${msg.id}`}
                        >
                          {!isMe && (
                            <Avatar className="w-7 h-7 flex-shrink-0 mt-1">
                              <AvatarImage src={msg.senderAvatar || undefined} />
                              <AvatarFallback className="text-xs">
                                {getInitials(msg.senderName.split(" ")[0], msg.senderName.split(" ")[1])}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          <div className={`max-w-[70%] ${isMe ? "items-end" : "items-start"}`}>
                            {!isMe && selectedRoom.type === "group" && (
                              <p className="text-[11px] text-muted-foreground mb-0.5 px-1">{msg.senderName}</p>
                            )}
                            <div
                              className={`rounded-2xl px-3 py-2 text-sm ${
                                isMe
                                  ? "bg-primary text-primary-foreground rounded-br-md"
                                  : "bg-muted rounded-bl-md"
                              }`}
                            >
                              {msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}
                              {msg.fileUrl && (
                                <div className="mt-1">
                                  {isImageFile(msg.fileType) ? (
                                    <div>
                                      <img
                                        src={msg.fileUrl}
                                        alt={msg.fileName || "Image"}
                                        className="max-w-full rounded-lg max-h-60 object-cover"
                                      />
                                      <div className="flex items-center gap-1 mt-1">
                                        <ImageIcon className="w-3 h-3" />
                                        <span className="text-xs truncate">{msg.fileName}</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <a
                                      href={msg.fileUrl}
                                      download={msg.fileName || true}
                                      className={`flex items-center gap-2 p-2 rounded-lg ${
                                        isMe ? "bg-primary-foreground/10" : "bg-background"
                                      }`}
                                    >
                                      <FileIcon className="w-5 h-5 flex-shrink-0" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium truncate">{msg.fileName}</p>
                                        <p className="text-[10px] opacity-70">{formatFileSize(msg.fileSize)}</p>
                                      </div>
                                      <Download className="w-4 h-4 flex-shrink-0 ml-auto" />
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                            <p className={`text-[10px] text-muted-foreground mt-0.5 px-1 ${isMe ? "text-right" : ""}`}>
                              {msg.createdAt ? format(new Date(msg.createdAt), "h:mm a") : ""}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* Message input */}
              <div className="flex items-center gap-2 pt-3 border-t mt-auto">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                  data-testid="input-file-upload"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sendFile.isPending}
                  data-testid="button-attach-file"
                >
                  {sendFile.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                </Button>
                <Input
                  placeholder="Type a message..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1"
                  data-testid="input-message"
                />
                <Button
                  size="icon"
                  onClick={handleSend}
                  disabled={!messageInput.trim() || sendMessage.isPending}
                  data-testid="button-send-message"
                >
                  {sendMessage.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <h2 className="text-lg font-semibold text-muted-foreground">Select a conversation</h2>
                <p className="text-sm text-muted-foreground/70 mt-1">
                  Choose a chat or start a new one
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NewChatDialog({
  currentUserId,
  onCreated,
}: {
  currentUserId: string;
  onCreated: (room: ChatRoomType) => void;
}) {
  const { toast } = useToast();
  const [chatType, setChatType] = useState<"direct" | "group">("direct");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState("");
  const [userSearch, setUserSearch] = useState("");

  const { data: allUsers = [], isLoading } = useQuery<ChatUser[]>({
    queryKey: ["/api/messages/users"],
  });

  const availableUsers = allUsers.filter(
    (u) => u.id !== currentUserId && `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase().includes(userSearch.toLowerCase())
  );

  const createRoom = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/messages/rooms", {
        type: chatType,
        name: chatType === "group" ? groupName : null,
        participantIds: selectedUsers,
      });
      return res.json();
    },
    onSuccess: (room) => {
      onCreated(room);
      setSelectedUsers([]);
      setGroupName("");
    },
    onError: (err: Error) => toast({ title: "Failed", description: err.message, variant: "destructive" }),
  });

  const toggleUser = (userId: string) => {
    if (chatType === "direct") {
      setSelectedUsers([userId]);
    } else {
      setSelectedUsers((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
      );
    }
  };

  const canCreate =
    selectedUsers.length > 0 &&
    (chatType === "direct" || (chatType === "group" && groupName.trim()));

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant={chatType === "direct" ? "default" : "outline"}
          className="flex-1"
          onClick={() => {
            setChatType("direct");
            setSelectedUsers([]);
          }}
          data-testid="button-type-direct"
        >
          <UserIcon className="w-4 h-4 mr-2" />
          Direct Message
        </Button>
        <Button
          variant={chatType === "group" ? "default" : "outline"}
          className="flex-1"
          onClick={() => {
            setChatType("group");
            setSelectedUsers([]);
          }}
          data-testid="button-type-group"
        >
          <Users className="w-4 h-4 mr-2" />
          Group Chat
        </Button>
      </div>

      {chatType === "group" && (
        <div>
          <Label htmlFor="group-name">Group Name</Label>
          <Input
            id="group-name"
            placeholder="Enter group name..."
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            data-testid="input-group-name"
          />
        </div>
      )}

      <div>
        <Label>Select {chatType === "direct" ? "User" : "Members"}</Label>
        <div className="relative mt-1 mb-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            className="pl-9"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            data-testid="input-search-users"
          />
        </div>
        <ScrollArea className="h-48">
          {isLoading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : availableUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6" data-testid="text-no-users">
              No other users found
            </p>
          ) : (
            <div className="space-y-1">
              {availableUsers.map((u) => (
                <div
                  key={u.id}
                  className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                    selectedUsers.includes(u.id) ? "bg-primary/10" : "hover-elevate"
                  }`}
                  onClick={() => toggleUser(u.id)}
                  data-testid={`user-select-${u.id}`}
                >
                  {chatType === "group" && (
                    <Checkbox checked={selectedUsers.includes(u.id)} className="pointer-events-none" />
                  )}
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={u.profileImageUrl || undefined} />
                    <AvatarFallback>{getInitials(u.firstName, u.lastName)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">
                    {u.firstName || ""} {u.lastName || ""}
                  </span>
                  {chatType === "direct" && selectedUsers.includes(u.id) && (
                    <Badge variant="secondary" className="ml-auto">Selected</Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {selectedUsers.length > 0 && chatType === "group" && (
        <div className="flex flex-wrap gap-1">
          {selectedUsers.map((uid) => {
            const u = allUsers.find((x) => x.id === uid);
            return (
              <Badge key={uid} variant="secondary" className="gap-1">
                {u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : uid}
              </Badge>
            );
          })}
        </div>
      )}

      <Button
        className="w-full"
        disabled={!canCreate || createRoom.isPending}
        onClick={() => createRoom.mutate()}
        data-testid="button-create-chat"
      >
        {createRoom.isPending ? (
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        ) : null}
        {chatType === "direct" ? "Start Conversation" : "Create Group"}
      </Button>
    </div>
  );
}
