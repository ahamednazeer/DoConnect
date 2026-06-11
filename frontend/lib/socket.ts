import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000';

class SocketClient {
  private socket: Socket | null = null;
  private token: string | null = null;

  connect(token: string) {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.token = token;
    this.socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('error', (error: any) => {
      console.error('Socket error:', error);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Message events
  sendMessage(recipientId: string, content: string) {
    if (this.socket) {
      this.socket.emit('send_message', { recipientId, content });
    }
  }

  onNewMessage(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('new_message', callback);
    }
  }

  onMessageSent(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('message_sent', callback);
    }
  }

  onQueuedMessages(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('queued_messages', callback);
    }
  }

  // Typing indicators
  startTyping(recipientId: string) {
    if (this.socket) {
      this.socket.emit('typing_start', { recipientId });
    }
  }

  stopTyping(recipientId: string) {
    if (this.socket) {
      this.socket.emit('typing_stop', { recipientId });
    }
  }

  onUserTyping(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('user_typing', callback);
    }
  }

  onUserStoppedTyping(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('user_stopped_typing', callback);
    }
  }

  // Read receipts
  markAsRead(messageId: string) {
    if (this.socket) {
      this.socket.emit('message_read', { messageId });
    }
  }

  onMessageReadReceipt(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('message_read_receipt', callback);
    }
  }

  // Remove listeners
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

const socketClient = new SocketClient();
export default socketClient;
