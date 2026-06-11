const Notification = require('../models/Notification');
const socketIO = require('../config/socket');

// Create notification and emit via socket
const createNotification = async (data) => {
  try {
    const notification = new Notification(data);
    await notification.save();
    
    // Emit to user via socket if connected
    const io = global.io;
    if (io) {
      io.to(`user:${data.userId}`).emit('new_notification', {
        notificationId: notification._id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        link: notification.link,
        createdAt: notification.createdAt
      });
    }
    
    return notification;
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

// Notify when answer is posted to user's question
const notifyQuestionAnswer = async (question, answer, answerAuthor) => {
  if (question.authorId.toString() === answer.authorId.toString()) {
    return; // Don't notify if answering own question
  }

  await createNotification({
    userId: question.authorId,
    type: 'answer',
    title: 'New Answer',
    message: `${answerAuthor.username} answered your question: "${question.title}"`,
    link: `/questions/${question._id}`,
    relatedUserId: answer.authorId,
    relatedQuestionId: question._id,
    relatedAnswerId: answer._id
  });
};

// Notify when comment is posted on user's answer
const notifyAnswerComment = async (answer, comment, commentAuthor) => {
  if (answer.authorId.toString() === comment.authorId.toString()) {
    return; // Don't notify if commenting on own answer
  }

  await createNotification({
    userId: answer.authorId,
    type: 'comment',
    title: 'New Comment',
    message: `${commentAuthor.username} commented on your answer`,
    link: `/questions/${answer.questionId}`,
    relatedUserId: comment.authorId,
    relatedAnswerId: answer._id
  });
};

// Notify when answer is liked
const notifyAnswerLike = async (answer, likerId, likerUsername) => {
  if (answer.authorId.toString() === likerId.toString()) {
    return; // Don't notify if liking own answer
  }

  await createNotification({
    userId: answer.authorId,
    type: 'like',
    title: 'Answer Liked',
    message: `${likerUsername} liked your answer`,
    link: `/questions/${answer.questionId}`,
    relatedUserId: likerId,
    relatedAnswerId: answer._id
  });
};

// Notify when content is approved/rejected
const notifyContentApproval = async (userId, contentType, status, contentTitle, contentId) => {
  const message = status === 'approved' 
    ? `Your ${contentType} "${contentTitle}" has been approved`
    : `Your ${contentType} "${contentTitle}" was not approved`;

  await createNotification({
    userId,
    type: 'approval',
    title: `${contentType.charAt(0).toUpperCase() + contentType.slice(1)} ${status}`,
    message,
    link: contentType === 'question' ? `/questions/${contentId}` : null
  });
};

// Notify when answer is accepted
const notifyAcceptedAnswer = async (answerId, answerAuthorId, questionId) => {
  await createNotification({
    userId: answerAuthorId,
    type: 'accepted_answer',
    title: 'Answer Accepted',
    message: 'Your answer was accepted as the best answer!',
    link: `/questions/${questionId}`,
    relatedAnswerId: answerId,
    relatedQuestionId: questionId
  });
};

// Notify when user is followed
const notifyNewFollower = async (followingId, followerId, followerUsername) => {
  await createNotification({
    userId: followingId,
    type: 'follow',
    title: 'New Follower',
    message: `${followerUsername} started following you`,
    link: `/profile/${followerId}`,
    relatedUserId: followerId
  });
};

// Notify when new chat message is received
const notifyNewChatMessage = async (recipientId, senderId, senderUsername, messagePreview) => {
  try {
    // Check if there's already a recent unread message notification from this sender (within last 5 minutes)
    const recentNotification = await Notification.findOne({
      userId: recipientId,
      type: 'message',
      relatedUserId: senderId,
      isRead: false,
      createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) }
    });

    // If there's a recent unread notification from same sender, update it instead of creating new one
    if (recentNotification) {
      const preview = messagePreview.length > 50 
        ? messagePreview.substring(0, 50) + '...' 
        : messagePreview;
      
      recentNotification.message = `${senderUsername}: ${preview}`;
      recentNotification.createdAt = new Date(); // Update timestamp
      await recentNotification.save();
      
      // Emit update via socket
      const io = global.io;
      if (io) {
        io.to(`user:${recipientId}`).emit('new_notification', {
          notificationId: recentNotification._id,
          type: recentNotification.type,
          title: recentNotification.title,
          message: recentNotification.message,
          link: recentNotification.link,
          createdAt: recentNotification.createdAt
        });
      }
      
      return recentNotification;
    }

    // Create new notification if no recent one exists
    const preview = messagePreview.length > 50 
      ? messagePreview.substring(0, 50) + '...' 
      : messagePreview;
      
    await createNotification({
      userId: recipientId,
      type: 'message',
      title: 'New Message',
      message: `${senderUsername}: ${preview}`,
      link: '/chat',
      relatedUserId: senderId
    });
  } catch (error) {
    console.error('Failed to create chat notification:', error);
  }
};

// Notify when question receives upvote (milestone notifications)
const notifyQuestionVote = async (questionId, questionAuthorId, voterId, voterUsername, voteValue, totalVotes) => {
  if (questionAuthorId.toString() === voterId.toString()) {
    return; // Don't notify if voting on own question
  }

  // Only notify on upvotes and at certain milestones
  if (voteValue !== 1) return;

  const milestones = [5, 10, 25, 50, 100, 250, 500];
  if (!milestones.includes(totalVotes)) return;

  await createNotification({
    userId: questionAuthorId,
    type: 'vote',
    title: 'Question Milestone!',
    message: `Your question reached ${totalVotes} upvotes! 🎉`,
    link: `/questions/${questionId}`,
    relatedUserId: voterId,
    relatedQuestionId: questionId
  });
};

module.exports = {
  createNotification,
  notifyQuestionAnswer,
  notifyAnswerComment,
  notifyAnswerLike,
  notifyContentApproval,
  notifyAcceptedAnswer,
  notifyNewFollower,
  notifyNewChatMessage,
  notifyQuestionVote
};
