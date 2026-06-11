const ChatMessage = require('../models/ChatMessage');
const ChatRequest = require('../models/ChatRequest');
const User = require('../models/User');
const { notifyNewMessage } = require('../services/notificationService');

// Get conversations
exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    // Get all unique conversation partners
    const sentMessages = await ChatMessage.distinct('recipientId', { senderId: userId });
    const receivedMessages = await ChatMessage.distinct('senderId', { recipientId: userId });
    
    const conversationPartnerIds = [...new Set([...sentMessages, ...receivedMessages])];

    // Get conversation details
    const conversations = await Promise.all(
      conversationPartnerIds.map(async (partnerId) => {
        const partner = await User.findById(partnerId).select('username');
        
        if (!partner) return null;

        // Get last message
        const lastMessage = await ChatMessage.findOne({
          $or: [
            { senderId: userId, recipientId: partnerId },
            { senderId: partnerId, recipientId: userId }
          ]
        }).sort({ createdAt: -1 });

        // Count unread messages
        const unreadCount = await ChatMessage.countDocuments({
          senderId: partnerId,
          recipientId: userId,
          isRead: false
        });

        return {
          userId: partner._id,
          username: partner.username,
          lastMessage: lastMessage ? {
            content: lastMessage.content,
            createdAt: lastMessage.createdAt,
            isRead: lastMessage.isRead
          } : null,
          unreadCount
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        conversations: conversations.filter(c => c !== null)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get messages with specific user
exports.getMessages = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const partnerId = req.params.userId;
    const { limit = 100, before } = req.query;

    const filter = {
      $or: [
        { senderId: userId, recipientId: partnerId },
        { senderId: partnerId, recipientId: userId }
      ]
    };

    if (before) {
      filter.createdAt = { $lt: new Date(before) };
    }

    const messages = await ChatMessage.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    // Mark received messages as read
    await ChatMessage.updateMany(
      {
        senderId: partnerId,
        recipientId: userId,
        isRead: false
      },
      { isRead: true }
    );

    res.status(200).json({
      success: true,
      data: {
        messages: messages.reverse().map(m => ({
          messageId: m._id,
          senderId: m.senderId,
          recipientId: m.recipientId,
          content: m.content,
          isRead: m.isRead,
          isDelivered: m.isDelivered,
          createdAt: m.createdAt
        })),
        hasMore: messages.length === parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};


// Send chat request
exports.sendChatRequest = async (req, res, next) => {
  try {
    const senderId = req.user.userId;
    const { recipientId, message } = req.body;

    if (senderId === recipientId) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Cannot send chat request to yourself'
        }
      });
    }

    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'User not found'
        }
      });
    }

    // Check if request already exists
    const existingRequest = await ChatRequest.findOne({
      $or: [
        { senderId, recipientId },
        { senderId: recipientId, recipientId: senderId }
      ]
    });

    if (existingRequest) {
      if (existingRequest.status === 'accepted') {
        return res.status(200).json({
          success: true,
          message: 'Chat already enabled',
          data: { status: 'accepted' }
        });
      }
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Chat request already exists'
        }
      });
    }

    // Create new request
    const chatRequest = new ChatRequest({
      senderId,
      recipientId,
      message: message || '',
      status: 'pending'
    });

    await chatRequest.save();

    // Send notification
    try {
      notifyNewMessage(recipientId, senderId, `wants to start a chat with you`).catch(err => 
        console.error('Notification failed:', err)
      );
    } catch (error) {
      console.error('Notification error:', error);
    }

    res.status(201).json({
      success: true,
      data: {
        requestId: chatRequest._id,
        status: chatRequest.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get chat requests (pending)
exports.getChatRequests = async (req, res, next) => {
  try {
    const userId = req.user.userId;

    const requests = await ChatRequest.find({
      recipientId: userId,
      status: 'pending'
    })
      .sort({ createdAt: -1 })
      .populate('senderId', 'username')
      .lean();

    res.status(200).json({
      success: true,
      data: {
        requests: requests.map(r => ({
          requestId: r._id,
          sender: {
            userId: r.senderId._id,
            username: r.senderId.username
          },
          message: r.message,
          createdAt: r.createdAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// Respond to chat request
exports.respondToChatRequest = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { requestId } = req.params;
    const { action } = req.body; // 'accept' or 'decline'

    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Invalid action'
        }
      });
    }

    const chatRequest = await ChatRequest.findOne({
      _id: requestId,
      recipientId: userId,
      status: 'pending'
    });

    if (!chatRequest) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Chat request not found'
        }
      });
    }

    chatRequest.status = action === 'accept' ? 'accepted' : 'declined';
    chatRequest.respondedAt = new Date();
    await chatRequest.save();

    res.status(200).json({
      success: true,
      data: {
        status: chatRequest.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// Check if chat is allowed between two users
exports.checkChatStatus = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { partnerId } = req.params;

    const chatRequest = await ChatRequest.findOne({
      $or: [
        { senderId: userId, recipientId: partnerId },
        { senderId: partnerId, recipientId: userId }
      ]
    });

    res.status(200).json({
      success: true,
      data: {
        canChat: chatRequest && chatRequest.status === 'accepted',
        status: chatRequest ? chatRequest.status : 'none',
        isPending: chatRequest && chatRequest.status === 'pending',
        isRequester: chatRequest && chatRequest.senderId.toString() === userId
      }
    });
  } catch (error) {
    next(error);
  }
};
