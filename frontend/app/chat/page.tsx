'use client';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';
import socketClient from '@/lib/socket';
import toast from 'react-hot-toast';

interface Message {
  messageId: string;
  senderId: string;
  recipientId: string;
  senderUsername?: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  isDelivered?: boolean;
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

interface ChatRequest {
  requestId: string;
  sender: {
    userId: string;
    username: string;
  };
  message: string;
  createdAt: string;
}

export default function ChatPage() {
  const searchParams = useSearchParams();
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
  const [chatRequests, setChatRequests] = useState<ChatRequest[]>([]);
  const [showChatRequests, setShowChatRequests] = useState(false);
  const [chatStatus, setChatStatus] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const selectedUserRef = useRef<Conversation | null>(null);

  // Keep selectedUserRef in sync with selectedUser
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  useEffect(() => {
    initializeChat();
    fetchChatRequests();
    return () => {
      socketClient.disconnect();
    };
  }, []);

  // Handle userId query parameter from profile page
  useEffect(() => {
    const userId = searchParams.get('userId');
    if (userId && currentUserId && userId !== currentUserId) {
      // Wait for conversations to load, then auto-select this user
      handleUserFromProfile(userId);
    }
  }, [searchParams, currentUserId, conversations]);

  const handleUserFromProfile = async (userId: string) => {
    try {
      // Check if conversation already exists
      const existingConv = conversations.find(c => c.userId === userId);
      if (existingConv) {
        selectConversation(existingConv);
        return;
      }

      // Fetch user profile to create a conversation object
      const userResponse: any = await api.getUserProfile(userId);
      if (userResponse.success) {
        const user = userResponse.data.user;
        const newConv: Conversation = {
          userId: user.userId,
          username: user.username,
          unreadCount: 0
        };
        selectConversation(newConv);
      }
    } catch (error) {
      console.error('Failed to handle user from profile:', error);
      toast.error('Failed to load user');
    }
  };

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
          console.log('New message received:', data);
          
          // Add message to current conversation if it's the selected one
          const currentSelectedUser = selectedUserRef.current;
          if (currentSelectedUser && data.senderId === currentSelectedUser.userId) {
            setMessages((prev) => {
              // Check if message already exists (to prevent duplicates)
              const exists = prev.some(m => m.messageId === data.messageId);
              if (exists) return prev;
              
              const newMessage = {
                messageId: data.messageId,
                senderId: data.senderId,
                recipientId: '',
                senderUsername: data.senderUsername,
                content: data.content,
                createdAt: data.createdAt,
                isRead: false,
                isDelivered: true,
              };
              
              // Automatically mark as read since user is viewing the conversation
              socketClient.markAsRead(data.messageId);
              
              return [...prev, newMessage];
            });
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
          console.log('Message sent confirmation:', data);
          // Update the temporary message with the real messageId and mark as delivered
          setMessages((prev) => prev.map(msg => {
            if (msg.messageId.startsWith('temp-')) {
              return { ...msg, messageId: data.messageId, isDelivered: true };
            }
            return msg;
          }));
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
          const currentSelectedUser = selectedUserRef.current;
          if (currentSelectedUser && data.userId === currentSelectedUser.userId) {
            setIsTyping(true);
          }
        });

        socketClient.onUserStoppedTyping((data) => {
          const currentSelectedUser = selectedUserRef.current;
          if (currentSelectedUser && data.userId === currentSelectedUser.userId) {
            setIsTyping(false);
          }
        });

        // Read receipt listener
        socketClient.onMessageReadReceipt((data) => {
          console.log('Message read receipt:', data);
          setMessages((prev) => prev.map(msg => {
            if (msg.messageId === data.messageId) {
              return { ...msg, isRead: true };
            }
            return msg;
          }));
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

    // Check chat status
    try {
      const statusResponse: any = await api.checkChatStatus(conversation.userId);
      if (statusResponse.success) {
        setChatStatus(statusResponse.data);
      }
    } catch (error) {
      console.error('Failed to check chat status:', error);
    }

    try {
      const response: any = await api.getMessages(conversation.userId, { limit: 100 });
      if (response.success) {
        const fetchedMessages = response.data.messages || [];
        setMessages(fetchedMessages);
        
        // Mark unread messages as read
        fetchedMessages.forEach((msg: Message) => {
          if (!msg.isRead && msg.senderId === conversation.userId) {
            socketClient.markAsRead(msg.messageId);
          }
        });
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !selectedUser) return;

    const content = messageInput.trim();

    // Check if chat request needs to be sent first
    if (chatStatus && chatStatus.status === 'none') {
      // Send chat request with the message
      try {
        const requestResponse: any = await api.sendChatRequest(selectedUser.userId, content);
        if (requestResponse.success) {
          toast.success('Chat request sent!');
          setMessageInput('');
          // Update chat status
          setChatStatus({ ...chatStatus, status: 'pending', canChat: false });
          return;
        }
      } catch (error: any) {
        console.error('Failed to send chat request:', error);
        toast.error(error.response?.data?.message || 'Failed to send chat request');
        return;
      }
    }

    // Check if chat is not yet accepted
    if (chatStatus && !chatStatus.canChat) {
      if (chatStatus.status === 'pending') {
        toast.error('Waiting for user to accept your chat request');
      } else if (chatStatus.status === 'declined') {
        toast.error('Your chat request was declined');
      }
      return;
    }

    // Send normal message
    socketClient.sendMessage(selectedUser.userId, content);

    // Optimistically add message to UI
    const tempMessage: Message = {
      messageId: `temp-${Date.now()}`,
      senderId: currentUserId,
      recipientId: selectedUser.userId,
      content,
      createdAt: new Date().toISOString(),
      isRead: false,
      isDelivered: false, // Initially not delivered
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

  const fetchChatRequests = async () => {
    try {
      const response: any = await api.getChatRequests();
      if (response.success) {
        setChatRequests(response.data.requests || []);
      }
    } catch (error) {
      console.error('Failed to fetch chat requests:', error);
    }
  };

  const handleSendChatRequest = async (userId: string) => {
    try {
      const response: any = await api.sendChatRequest(userId, requestMessage);
      if (response.success) {
        toast.success('Chat request sent!');
        setShowUserSearch(false);
        setSearchQuery('');
        setSearchResults([]);
        setRequestMessage('');
        
        // Start conversation
        const user = searchResults.find(u => u.userId === userId);
        if (user) {
          const newConv: Conversation = {
            userId: user.userId,
            username: user.username,
            unreadCount: 0
          };
          setConversations(prev => [newConv, ...prev]);
          await selectConversation(newConv);
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to send chat request');
    }
  };

  const handleRespondToRequest = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      const response: any = await api.respondToChatRequest(requestId, action);
      if (response.success) {
        toast.success(action === 'accept' ? 'Chat request accepted!' : 'Chat request declined');
        
        // Remove from requests list
        setChatRequests(prev => prev.filter(r => r.requestId !== requestId));
        
        // If accepted, refresh conversations
        if (action === 'accept') {
          await fetchConversations();
        }
      }
    } catch (error: any) {
      toast.error('Failed to respond to chat request');
    }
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
              className="btn-primary w-full mb-2 flex items-center justify-center gap-2"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M12 5v14m-7-7h14" />
              </svg>
              New Chat
            </button>

            {/* Chat Requests Button */}
            <button
              onClick={() => setShowChatRequests(true)}
              className="w-full mb-4 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center justify-center gap-2 relative"
            >
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75" />
              </svg>
              Chat Requests
              {chatRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {chatRequests.length}
                </span>
              )}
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
                            <div className={`flex items-center gap-1 mt-1 ${isMe ? 'text-white/70' : 'text-[#3d6080]'}`}>
                              <span className="text-[10px]">{formatTime(message.createdAt)}</span>
                              {isMe && (
                                <span className="text-[10px]">
                                  {message.isRead ? (
                                    // Double check (bright blue) - Read
                                    <svg className="w-4 h-4 text-[#00d9ff]" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M0.41,13.41L6,19L7.41,17.58L1.83,12M22.24,5.58L11.66,16.17L7.5,12L6.07,13.41L11.66,19L23.66,7M18,7L16.59,5.58L10.24,11.93L11.66,13.34L18,7Z" />
                                    </svg>
                                  ) : message.isDelivered !== false ? (
                                    // Single check (light gray) - Delivered
                                    <svg className="w-4 h-4 text-white/50" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z" />
                                    </svg>
                                  ) : (
                                    // Clock - Sending/Not delivered
                                    <svg className="w-3 h-3 text-white/50" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z" />
                                    </svg>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Status Banner */}
                {chatStatus && chatStatus.status === 'pending' && (
                  <div className="p-3 bg-yellow-900/20 border border-yellow-700/50 rounded-lg mb-2">
                    <p className="text-sm text-yellow-400 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      {chatStatus.isRequester 
                        ? `Chat request sent. Waiting for ${selectedUser.username} to accept...`
                        : 'You have a pending chat request from this user. Check your requests.'}
                    </p>
                  </div>
                )}

                {chatStatus && chatStatus.status === 'declined' && (
                  <div className="p-3 bg-red-900/20 border border-red-700/50 rounded-lg mb-2">
                    <p className="text-sm text-red-400 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Your chat request was declined
                    </p>
                  </div>
                )}

                {chatStatus && chatStatus.status === 'none' && (
                  <div className="p-3 bg-blue-900/20 border border-blue-700/50 rounded-lg mb-2">
                    <p className="text-sm text-blue-400 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Type your first message to send a chat request to {selectedUser.username}
                    </p>
                  </div>
                )}

                {/* Message Input */}
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => handleTyping(e.target.value)}
                    className="input-field flex-1"
                    placeholder={
                      chatStatus?.status === 'pending' 
                        ? "Waiting for acceptance..." 
                        : chatStatus?.status === 'declined'
                        ? "Request declined"
                        : chatStatus?.status === 'none'
                        ? "Type a message to send chat request..."
                        : "Type a message..."
                    }
                    maxLength={5000}
                    disabled={chatStatus?.status === 'pending' || chatStatus?.status === 'declined'}
                  />
                  <button 
                    type="submit" 
                    disabled={!messageInput.trim() || chatStatus?.status === 'pending' || chatStatus?.status === 'declined'} 
                    className="btn-primary"
                  >
                    {chatStatus?.status === 'none' ? 'Send Request' : 'Send'}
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
                      onClick={() => {
                        const newConv: Conversation = {
                          userId: user.userId,
                          username: user.username,
                          unreadCount: 0
                        };
                        selectConversation(newConv);
                        setShowUserSearch(false);
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="w-full p-3 rounded-sm border border-[#1e3a5f] hover:border-[#0ea5e9] transition-all text-left"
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

        {/* Chat Requests Modal */}
        {showChatRequests && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowChatRequests(false)}>
            <div className="card max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-chivo font-bold text-xl text-[#e8f4fd]">Chat Requests</h3>
                <button
                  onClick={() => setShowChatRequests(false)}
                  className="text-[#7aa3c8] hover:text-[#e8f4fd] transition-colors"
                >
                  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-3">
                {chatRequests.length === 0 ? (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto text-[#3d6080] mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75" />
                    </svg>
                    <p className="text-[#7aa3c8] text-sm">No pending chat requests</p>
                  </div>
                ) : (
                  chatRequests.map((request) => (
                    <div key={request.requestId} className="p-4 bg-[rgba(14,165,233,0.05)] border border-[#1e3a5f] rounded-lg">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold flex-shrink-0">
                          {request.sender.username.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm text-[#e8f4fd] mb-1">{request.sender.username}</h4>
                          {request.message && (
                            <p className="text-xs text-[#7aa3c8] mb-2">{request.message}</p>
                          )}
                          <p className="text-xs text-[#3d6080]">
                            {new Date(request.createdAt).toLocaleDateString()} {new Date(request.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRespondToRequest(request.requestId, 'accept')}
                          className="flex-1 px-3 py-2 bg-[#0ea5e9] hover:bg-[#0ea5e9]/80 text-white rounded-lg transition-colors text-sm font-medium"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleRespondToRequest(request.requestId, 'decline')}
                          className="flex-1 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm font-medium"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DoConnectLayout>
  );
}
