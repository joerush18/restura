"use client";

import React, { useState } from "react";
import { Business } from "@prisma/client";
import {
  MessageSquare,
  Send,
  Search,
  MoreVertical,
  Phone,
  Video,
  Image,
  Paperclip,
  Smile,
  Check,
  CheckCheck,
} from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Badge } from "@restura/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@restura/components/ui/avatar";
import { cn } from "@restura/lib/utils";

interface Message {
  id: string;
  sender: "customer" | "restaurant";
  content: string;
  timestamp: string;
  read: boolean;
}

interface Conversation {
  id: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  avatar?: string;
  messages: Message[];
}

interface MessagesClientProps {
  business: Business;
}

const MessagesClient: React.FC<MessagesClientProps> = ({ business: _ }) => {
  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);
  const [newMessage, setNewMessage] = useState("");

  // Mock data for conversations
  const conversations: Conversation[] = [
    {
      id: "1",
      customerName: "John Smith",
      customerEmail: "john@example.com",
      lastMessage: "What's your best pizza?",
      lastMessageTime: "2 min ago",
      unreadCount: 2,
      messages: [
        {
          id: "1",
          sender: "customer",
          content: "Hi, I'd like to order a pizza",
          timestamp: "10:30 AM",
          read: true,
        },
        {
          id: "2",
          sender: "restaurant",
          content:
            "Hello! We'd be happy to help you with your order. What type of pizza would you like?",
          timestamp: "10:32 AM",
          read: true,
        },
        {
          id: "3",
          sender: "customer",
          content: "What's your best pizza?",
          timestamp: "10:35 AM",
          read: false,
        },
      ],
    },
    {
      id: "2",
      customerName: "Sarah Johnson",
      customerEmail: "sarah@example.com",
      lastMessage: "Is the delivery free?",
      lastMessageTime: "1 hour ago",
      unreadCount: 0,
      messages: [
        {
          id: "1",
          sender: "customer",
          content: "Do you offer free delivery?",
          timestamp: "9:15 AM",
          read: true,
        },
        {
          id: "2",
          sender: "restaurant",
          content: "Yes, we offer free delivery for orders over $25",
          timestamp: "9:17 AM",
          read: true,
        },
        {
          id: "3",
          sender: "customer",
          content: "Is the delivery free?",
          timestamp: "9:20 AM",
          read: true,
        },
      ],
    },
    {
      id: "3",
      customerName: "Mike Wilson",
      customerEmail: "mike@example.com",
      lastMessage: "Thanks for the quick delivery!",
      lastMessageTime: "3 hours ago",
      unreadCount: 0,
      messages: [
        {
          id: "1",
          sender: "customer",
          content: "How long does delivery take?",
          timestamp: "7:30 AM",
          read: true,
        },
        {
          id: "2",
          sender: "restaurant",
          content: "Usually 30-45 minutes depending on your location",
          timestamp: "7:32 AM",
          read: true,
        },
        {
          id: "3",
          sender: "customer",
          content: "Thanks for the quick delivery!",
          timestamp: "8:15 AM",
          read: true,
        },
      ],
    },
  ];

  const currentConversation = conversations.find(
    (c) => c.id === selectedConversation
  );

  const handleSendMessage = () => {
    if (newMessage.trim() && selectedConversation) {
      // Here you would typically send the message to your backend
      // Message sent
      setNewMessage("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] surface overflow-hidden">
      {/* Conversations Sidebar */}
      <div className="w-80 border-r border-border bg-muted">
        <div className="p-4 border-b border-border bg-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">
              Messages
            </h2>
            <Button size="sm" variant="outline">
              <MessageSquare className="h-4 w-4 mr-2" />
              New Chat
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={cn(
                "p-4 border-b border-border cursor-pointer hover:bg-accent transition-colors",
                selectedConversation === conversation.id &&
                  "bg-primary/5 border-primary/20"
              )}
              onClick={() => setSelectedConversation(conversation.id)}
            >
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={conversation.avatar} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {conversation.customerName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-foreground truncate">
                      {conversation.customerName}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {conversation.lastMessageTime}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {conversation.lastMessage}
                  </p>
                </div>
                {conversation.unreadCount > 0 && (
                  <Badge className="ml-2 bg-primary text-primary-foreground text-xs">
                    {conversation.unreadCount}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-border bg-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={currentConversation.avatar} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {currentConversation.customerName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium text-foreground">
                      {currentConversation.customerName}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {currentConversation.customerEmail}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button size="sm" variant="ghost">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost">
                    <Video className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {currentConversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    message.sender === "restaurant"
                      ? "justify-end"
                      : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-xs lg:max-w-md px-4 py-2 rounded-lg",
                      message.sender === "restaurant"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    )}
                  >
                    <p className="text-sm">{message.content}</p>
                    <div className="flex items-center justify-end mt-1 space-x-1">
                      <span className="text-xs opacity-70">
                        {message.timestamp}
                      </span>
                      {message.sender === "restaurant" && (
                        <div className="flex items-center">
                          {message.read ? (
                            <CheckCheck className="h-3 w-3" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-border bg-card">
              <div className="flex items-center space-x-2">
                <Button size="sm" variant="ghost">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost">
                  <Image className="h-4 w-4" />
                </Button>
                <div className="flex-1">
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                </div>
                <Button size="sm" variant="ghost">
                  <Smile className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                Select a conversation
              </h3>
              <p className="text-muted-foreground">
                Choose a conversation from the sidebar to start messaging
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesClient;
