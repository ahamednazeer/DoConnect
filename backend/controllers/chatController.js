const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');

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
          createdAt: m.createdAt
        })),
        hasMore: messages.length === parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};
