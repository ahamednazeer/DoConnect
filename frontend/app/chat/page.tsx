'use client';
import { useEffect, useState, useRef } from 'react';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';
import socketClient from '@/lib/socket';

interface Message {
  messageId: string;
  senderId: string;
  recipientId: string;
  senderUsername?: string;
  content: string;
  createdAt: string;
  isRead: boolean;
}

interface Conversation {
  userId: string;
  username: string;
  lastMessage?: {
    content: string;
    createdAt: string;
    isRead: boolean;
  };
  unreadCount: number;
}

interface User {
  userId: string;
  username: string;
  email: string;
  reputation?: number;
}

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    initializeChat();
    return () => {
      socketClient.disconnect();
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeChat = async () => {
    try {
      // Get current user ID
      const userResponse: any = await api.getMe();
      if (userResponse.success) {
        setCurrentUserId(userResponse.data.userId);
      }

      // Get token and connect socket
      const token = localStorage.getItem('token');
      if (token) {
        socketClient.connect(token);
        setConnected(true);

        // Setup socket listeners
        socketClient.onNewMessage((data) => {
          // Add message to current conversation if it's the selected one
          if (selectedUser && data.senderId === selectedUser.userId) {
            setMessages((prev) => [...prev, {
              messageId: data.messageId,
              senderId: data.senderId,
              recipientId: '',
              senderUsername: data.senderUsername,
              content: data.content,
              createdAt: data.createdAt,
              isRead: false,
            }]);
          }
          
          // Update conversations list with new message
          setConversations(prev => {
            const existingIndex = prev.findIndex(c => c.userId === data.senderId);
            if (existingIndex >= 0) {
              // Move conversation to top and update last message
              const updated = [...prev];
              const conv = updated[existingIndex];
              conv.lastMessage = {
                content: data.content,
                createdAt: data.createdAt,
                isRead: false
              };
              conv.unreadCount = (conv.unreadCount || 0) + 1;
              // Move to top
              updated.splice(existingIndex, 1);
              updated.unshift(conv);
              return updated;
            } else {
              // New conversation - refetch to get user details
              fetchConversations();
              return prev;
            }
          });
        });

        socketClient.onMessageSent((data) => {
          console.log('Message sent:', data);
        });

        socketClient.onQueuedMessages((data) => {
          if (data.messages && data.messages.length > 0) {
            setMessages((prev) => [...data.messages.map((m: any) => ({
              messageId: m.messageId,
              senderId: m.senderId,
              recipientId: '',
              senderUsername: m.senderUsername,
              content: m.content,
              createdAt: m.createdAt,
              isRead: false,
            })), ...prev]);
          }
        });

        socketClient.onUserTyping((data) => {
          if (selectedUser && data.userId === selectedUser.userId) {
            setIsTyping(true);
          }
        });

        socketClient.onUserStoppedTyping((data) => {
          if (selectedUser && data.userId === selectedUser.userId) {
            setIsTyping(false);
          }
        });
      }

      // Fetch conversations
      await fetchConversations();
    } catch (error) {
      console.error('Failed to initialize chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversations = async () => {
    try {
      const response: any = await api.getConversations();
      if (response.success) {
        const convs = response.data.conversations || [];
        // Deduplicate by userId
        const uniqueConvs = convs.reduce((acc: Conversation[], conv: Conversation) => {
          if (!acc.find(c => c.userId === conv.userId)) {
            acc.push(conv);
          }
          return acc;
        }, []);
        setConversations(uniqueConvs);
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    }
  };

  const selectConversation = async (conversation: Conversation) => {
    setSelectedUser(conversation);
    setMessages([]);

    try {
      const response: any = await api.getMessages(conversation.userId, { limit: 100 });
      if (response.success) {
        setMessages(response.data.messages || []);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedUser) return;

    const content = messageInput.trim();
    socketClient.sendMessage(selectedUser.userId, content);

    // Optimistically add message to UI
    const tempMessage: Message = {
      messageId: `temp-${Date.now()}`,
      senderId: currentUserId,
      recipientId: selectedUser.userId,
      content,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setMessages((prev) => [...prev, tempMessage]);
    setMessageInput('');
    
    // Stop typing indicator
    socketClient.stopTyping(selectedUser.userId);
  };

  const handleTyping = (value: string) => {
    setMessageInput(value);

    if (!selectedUser) return;

    // Start typing indicator
    socketClient.startTyping(selectedUser.userId);

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socketClient.stopTyping(selectedUser.userId);
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSearchUsers = async (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce search
    searchTimeoutRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const response: any = await api.searchUsers(query);
        if (response.success) {
          setSearchResults(response.data.users || []);
        }
      } catch (error) {
        console.error('Failed to search users:', error);
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const startNewConversation = (user: User) => {
    // Check if conversation already exists
    const existing = conversations.find(c => c.userId === user.userId);
    if (existing) {
      selectConversation(existing);
      setShowUserSearch(false);
      setSearchQuery('');
      setSearchResults([]);
      return;
    }
    
    // Create a temporary conversation
    const newConv: Conversation = {
      userId: user.userId,
      username: user.username,
      unreadCount: 0
    };
    setConversations(prev => [newConv, ...prev]);
    setSelectedUser(newConv);
    setMessages([]);
    setShowUserSearch(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <DoConnectLayout title="Chat">
        <div className="text-center py-12">
          <div className="animate-pulse text-[#7aa3c8]">Loading chat...</div>
        </div>
      </DoConnectLayout>
    );
  }

  return (
    <DoConnectLayout title="Chat">
      <div className="max-w-7xl mx-auto h-[calc(100vh-200px)]">
        <div className="flex gap-4 h-full">
          {/* Conversations List */}
          <div className="w-80 card flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-[#1e3a5f]">
              <h2 className="font-chivo font-bold text-lg text-[#e8f4fd]">Conversations</h2>
              <div className="flex items-center gap-2">
                {connected ? (
                  <span className="flex items-center gap-1 text-xs text-[#00d97e]">
                    <span className="w-2 h-2 rounded-full bg-[#00d97e] animate-pulse"></span>
                    Connected
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-[#f03e3e]">
                    <span className="w-2 h-2 rounded-full bg-[#f03e3e]"></span>
                    Disconnected
                  </span>
                )}
              </div>
            </div>

            {/* New Chat Button */}
            <button
              onClick={() => setShowUserSearch(true)}
              className="btn-primary w-full mb-4 flex items-center justify-center gap-2"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M12 5v14m-7-7h14" />
              </svg>
              New Chat
            </button>

            <div className="flex-1 overflow-y-auto space-y-2">
              {conversations.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-[#7aa3c8] text-sm">No conversations yet</p>
                  <p className="text-[#3d6080] text-xs mt-2">Click "New Chat" to start</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.userId}
                    onClick={() => selectConversation(conv)}
                    className={`w-full p-3 rounded-sm text-left transition-all ${
                      selectedUser?.userId === conv.userId
                        ? 'bg-[rgba(14,165,233,0.1)] border border-[#0ea5e9]'
                        : 'hover:bg-[rgba(14,165,233,0.05)] border border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                            {conv.username.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-sm text-[#e8f4fd] truncate">{conv.username}</h3>
                            {conv.lastMessage && (
                              <p className="text-xs text-[#7aa3c8] truncate">{conv.lastMessage.content}</p>
                            )}
                          </div>
                        </div>
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="bg-[#0ea5e9] text-white text-xs font-bold px-2 py-1 rounded-full flex-shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 card flex flex-col">
            {!selectedUser ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <svg className="w-16 h-16 mx-auto text-[#3d6080] mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p className="text-[#7aa3c8]">Select a conversation to start chatting</p>
                </div>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="pb-4 border-b border-[#1e3a5f] mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold">
                      {selectedUser.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-chivo font-bold text-lg text-[#e8f4fd]">{selectedUser.username}</h3>
                      {isTyping && <p className="text-xs text-[#7aa3c8]">typing...</p>}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-[#7aa3c8] text-sm">No messages yet. Start the conversation!</p>
                    </div>
                  ) : (
                    messages.map((message, idx) => {
                      const isMe = message.senderId === currentUserId;
                      return (
                        <div key={message.messageId || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[70%] ${isMe ? 'bg-[#0ea5e9] text-white' : 'bg-[#111f33] text-[#e8f4fd]'} rounded-lg p-3`}>
                            {!isMe && message.senderUsername && (
                              <p className="text-xs text-[#7aa3c8] mb-1">{message.senderUsername}</p>
                            )}
                            <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                            <p className={`text-[10px] mt-1 ${isMe ? 'text-white/70' : 'text-[#3d6080]'}`}>
                              {formatTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => handleTyping(e.target.value)}
                    className="input-field flex-1"
                    placeholder="Type a message..."
                    maxLength={5000}
                  />
                  <button type="submit" disabled={!messageInput.trim()} className="btn-primary">
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>

        {/* User Search Modal */}
        {showUserSearch && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowUserSearch(false)}>
            <div className="card max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-chivo font-bold text-xl text-[#e8f4fd]">Start New Chat</h3>
                <button
                  onClick={() => setShowUserSearch(false)}
                  className="text-[#7aa3c8] hover:text-[#e8f4fd] transition-colors"
                >
                  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Search Input */}
              <div className="mb-4">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchUsers(e.target.value)}
                  className="input-field w-full"
                  placeholder="Search users by username or email..."
                  autoFocus
                />
              </div>

              {/* Search Results */}
              <div className="max-h-96 overflow-y-auto space-y-2">
                {searching ? (
                  <div className="text-center py-8">
                    <div className="animate-pulse text-[#7aa3c8]">Searching...</div>
                  </div>
                ) : searchQuery && searchResults.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-[#7aa3c8]">No users found</p>
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((user) => (
                    <button
                      key={user.userId}
                      onClick={() => startNewConversation(user)}
                      className="w-full p-3 rounded-sm text-left hover:bg-[rgba(14,165,233,0.05)] border border-transparent hover:border-[#0ea5e9] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold flex-shrink-0">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm text-[#e8f4fd] truncate">{user.username}</h4>
                          <p className="text-xs text-[#7aa3c8] truncate">{user.email}</p>
                          {user.reputation !== undefined && (
                            <p className="text-xs text-[#3d6080]">{user.reputation} reputation</p>
                          )}
                        </div>
                        <svg className="w-5 h-5 text-[#0ea5e9] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                          <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto text-[#3d6080] mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <p className="text-[#7aa3c8] text-sm">Search for users to start chatting</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}
