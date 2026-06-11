const QuestionVote = require('../models/QuestionVote');
const Question = require('../models/Question');
const User = require('../models/User');
const { notifyQuestionVote } = require('../services/notificationService');

// Vote on a question (upvote or downvote)
exports.voteQuestion = async (req, res) => {
  try {
    const { questionId } = req.params;
    const { value } = req.body; // 1 for upvote, -1 for downvote
    const userId = req.user.userId;

    // Validate vote value
    if (![1, -1].includes(value)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vote value. Use 1 for upvote, -1 for downvote.'
      });
    }

    // Check if question exists
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Check if user already voted
    let existingVote = await QuestionVote.findOne({ question: questionId, user: userId });

    if (existingVote) {
      // If same vote, remove it (toggle off)
      if (existingVote.value === value) {
        await QuestionVote.deleteOne({ _id: existingVote._id });
        
        // Update question vote count
        const voteCount = await QuestionVote.countDocuments({ question: questionId, value: 1 }) -
                         await QuestionVote.countDocuments({ question: questionId, value: -1 });
        question.voteScore = voteCount;
        await question.save();

        return res.json({
          success: true,
          data: {
            action: 'removed',
            votes: voteCount
          },
          message: 'Vote removed'
        });
      }

      // If different vote, update it
      existingVote.value = value;
      await existingVote.save();
    } else {
      // Create new vote
      existingVote = await QuestionVote.create({
        question: questionId,
        user: userId,
        value
      });
    }

    // Calculate new vote count
    const upvotes = await QuestionVote.countDocuments({ question: questionId, value: 1 });
    const downvotes = await QuestionVote.countDocuments({ question: questionId, value: -1 });
    const voteCount = upvotes - downvotes;

    // Update question
    question.voteScore = voteCount;
    question.upvotes = upvotes;
    question.downvotes = downvotes;
    await question.save();

    // Update author's reputation
    const reputationChange = value === 1 ? 5 : -2;
    await User.findByIdAndUpdate(question.authorId, {
      $inc: { reputation: reputationChange }
    });

    // Send notification for vote milestones
    const voter = await User.findById(userId).select('username');
    notifyQuestionVote(
      questionId,
      question.authorId,
      userId,
      voter.username,
      value,
      voteCount
    ).catch(err => console.error('Vote notification failed:', err));

    res.json({
      success: true,
      data: {
        action: 'voted',
        value,
        votes: voteCount
      },
      message: value === 1 ? 'Upvoted successfully' : 'Downvoted successfully'
    });
  } catch (error) {
    console.error('Vote question error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to vote on question'
    });
  }
};

// Get user's vote on a question
exports.getUserVote = async (req, res) => {
  try {
    const { questionId } = req.params;
    const userId = req.user.userId;

    const vote = await QuestionVote.findOne({ question: questionId, user: userId });

    res.json({
      success: true,
      data: {
        value: vote ? vote.value : 0
      }
    });
  } catch (error) {
    console.error('Get user vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user vote'
    });
  }
};

// Get vote statistics for a question
exports.getVoteStats = async (req, res) => {
  try {
    const { questionId } = req.params;

    const upvotes = await QuestionVote.countDocuments({ question: questionId, value: 1 });
    const downvotes = await QuestionVote.countDocuments({ question: questionId, value: -1 });

    res.json({
      success: true,
      data: {
        upvotes,
        downvotes,
        total: upvotes - downvotes
      }
    });
  } catch (error) {
    console.error('Get vote stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get vote statistics'
    });
  }
};
