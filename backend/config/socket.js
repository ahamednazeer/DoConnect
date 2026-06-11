const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const ChatMessage = require('../models/ChatMessage');
const TokenBlacklist = require('../models/TokenBlacklist');
const { notifyNewChatMessage } = require('../services/notificationService');

const configureSocket = (server) => {
  const io = socketIO(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true
    }
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Check blacklist
      const blacklisted = await TokenBlacklist.findOne({ token });
      if (blacklisted) {
        return next(new Error('Token invalid'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.username = decoded.username;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`);
    
    // Join user-specific room
    socket.join(`user:${socket.userId}`);
    
    // Deliver queued messages
    deliverQueuedMessages(socket, io);
    
    // Handle send_message event
    socket.on('send_message', async (data) => {
      try {
        const { recipientId, content } = data;
        
        // Validate
        if (!content || content.trim().length === 0 || content.length > 5000) {
          return socket.emit('error', { code: 400, message: 'Invalid message content' });
        }
        
        // Save to database
        const message = new ChatMessage({
          senderId: socket.userId,
          recipientId,
          content: content.trim(),
          isDelivered: false
        });
        await message.save();
        
        // Check if recipient is online
        const recipientSockets = await io.in(`user:${recipientId}`).fetchSockets();
        
        if (recipientSockets.length > 0) {
          // Deliver immediately
          io.to(`user:${recipientId}`).emit('new_message', {
            messageId: message._id,
            senderId: socket.userId,
            senderUsername: socket.username,
            content: message.content,
            createdAt: message.createdAt
          });
          
          message.isDelivered = true;
          await message.save();
        }
        
        // Create in-app notification for recipient (always, even if online)
        notifyNewChatMessage(recipientId, socket.userId, socket.username, content.trim())
          .catch(err => console.error('Failed to create chat notification:', err));
        
        // Confirm to sender
        socket.emit('message_sent', {
          messageId: message._id,
          timestamp: message.createdAt
        });
        
      } catch (error) {
        socket.emit('error', { code: 500, message: 'Failed to send message' });
      }
    });
    
    socket.on('message_read', async (data) => {
      try {
        const message = await ChatMessage.findByIdAndUpdate(
          data.messageId, 
          { isRead: true },
          { new: true }
        );
        
        if (message) {
          // Notify sender that message was read
          io.to(`user:${message.senderId}`).emit('message_read_receipt', {
            messageId: data.messageId,
            readBy: socket.userId,
            readAt: new Date()
          });
        }
      } catch (error) {
        console.error('Failed to mark message as read:', error);
      }
    });
    
    socket.on('typing_start', (data) => {
      io.to(`user:${data.recipientId}`).emit('user_typing', {
        userId: socket.userId,
        username: socket.username
      });
    });
    
    socket.on('typing_stop', (data) => {
      io.to(`user:${data.recipientId}`).emit('user_stopped_typing', {
        userId: socket.userId
      });
    });
    
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
    });
  });

  return io;
};

const deliverQueuedMessages = async (socket, io) => {
  try {
    const queuedMessages = await ChatMessage.find({
      recipientId: socket.userId,
      isDelivered: false
    }).populate('senderId', 'username').sort({ createdAt: 1 });
    
    if (queuedMessages.length > 0) {
      socket.emit('queued_messages', {
        messages: queuedMessages.map(m => ({
          messageId: m._id,
          senderId: m.senderId._id,
          senderUsername: m.senderId.username,
          content: m.content,
          createdAt: m.createdAt
        }))
      });
      
      // Mark as delivered
      await ChatMessage.updateMany(
        { _id: { $in: queuedMessages.map(m => m._id) } },
        { isDelivered: true }
      );
    }
  } catch (error) {
    console.error('Failed to deliver queued messages:', error);
  }
};

module.exports = configureSocket;
