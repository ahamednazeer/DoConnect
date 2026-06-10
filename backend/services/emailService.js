const nodemailer = require('nodemailer');

// Check if SMTP is configured
const isConfigured = process.env.SMTP_USER && 
                     process.env.SMTP_PASS && 
                     process.env.SMTP_USER !== 'your-email@gmail.com' &&
                     process.env.SMTP_PASS !== 'your-16-digit-app-password';

// Create transporter only if configured
let transporter = null;

if (isConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  // Verify connection
  transporter.verify((error) => {
    if (error) {
      console.log('Email service error:', error.message);
    } else {
      console.log('Email service ready');
    }
  });
} else {
  console.log('Email service not configured - emails will be skipped');
  console.log('To enable emails:');
  console.log('1. Enable 2-Step Verification in your Google Account');
  console.log('2. Generate App Password at https://myaccount.google.com/apppasswords');
  console.log('3. Update SMTP_USER and SMTP_PASS in .env file');
  console.log('4. Restart the backend container');
}

// Send email to all admins
const sendAdminNotification = async (subject, html) => {
  try {
    // Check if SMTP is configured
    if (!transporter) {
      console.log('Email notification skipped - SMTP not configured');
      return;
    }

    const User = require('../models/User');
    const admins = await User.find({ role: 'Admin', isActive: true }).select('email');

    if (admins.length === 0) {
      console.log('No admins found to notify');
      return;
    }

    const promises = admins.map(admin =>
      transporter.sendMail({
        from: process.env.SMTP_FROM || 'DoConnect <noreply@doconnect.com>',
        to: admin.email,
        subject,
        html
      })
    );

    await Promise.all(promises);
    console.log(`Email sent to ${admins.length} admin(s)`);
  } catch (error) {
    console.error('Failed to send email:', error.message);
    // Don't throw - email failure shouldn't block operations
  }
};

// Send notification for new question
const notifyNewQuestion = async (question, author) => {
  const subject = '[DoConnect] New Question Pending Approval';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #0ea5e9;">New Question Submitted</h2>
      <p><strong>Author:</strong> ${author.username}</p>
      <p><strong>Title:</strong> ${question.title}</p>
      <p><strong>Content:</strong></p>
      <blockquote style="border-left: 3px solid #0ea5e9; padding-left: 15px; color: #555;">
        ${question.content.substring(0, 300)}${question.content.length > 300 ? '...' : ''}
      </blockquote>
      <p><a href="${process.env.APP_URL}/admin" style="background-color: #0ea5e9; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">Review in Dashboard</a></p>
      <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #888; font-size: 12px;">This is an automated notification from DoConnect</p>
    </div>
  `;
  
  await sendAdminNotification(subject, html);
};

// Send notification for new answer
const notifyNewAnswer = async (answer, question, author) => {
  const subject = '[DoConnect] New Answer Pending Approval';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #00d97e;">New Answer Submitted</h2>
      <p><strong>Author:</strong> ${author.username}</p>
      <p><strong>Question:</strong> ${question.title}</p>
      <p><strong>Answer:</strong></p>
      <blockquote style="border-left: 3px solid #00d97e; padding-left: 15px; color: #555;">
        ${answer.content.substring(0, 300)}${answer.content.length > 300 ? '...' : ''}
      </blockquote>
      <p><a href="${process.env.APP_URL}/admin" style="background-color: #00d97e; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">Review in Dashboard</a></p>
      <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #888; font-size: 12px;">This is an automated notification from DoConnect</p>
    </div>
  `;
  
  await sendAdminNotification(subject, html);
};

// Send password reset email
const sendPasswordResetEmail = async (email, resetToken) => {
  // Check if SMTP is configured
  if (!transporter) {
    console.log('Password reset email skipped - SMTP not configured');
    return;
  }

  const resetUrl = `${process.env.APP_URL}/reset-password?token=${resetToken}`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #0ea5e9;">Password Reset Request</h2>
      <p>You requested to reset your password for DoConnect.</p>
      <p>Click the button below to reset your password:</p>
      <p><a href="${resetUrl}" style="background-color: #0ea5e9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Reset Password</a></p>
      <p style="color: #888; margin-top: 20px;">This link will expire in 1 hour.</p>
      <p style="color: #888;">If you didn't request this, please ignore this email.</p>
      <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #888; font-size: 12px;">This is an automated email from DoConnect</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'DoConnect <noreply@doconnect.com>',
      to: email,
      subject: 'Reset Your Password - DoConnect',
      html
    });
    console.log('Password reset email sent to:', email);
  } catch (error) {
    console.error('Failed to send password reset email:', error.message);
    throw error;
  }
};

// Send email verification
const sendVerificationEmail = async (email, verificationToken) => {
  // Check if SMTP is configured
  if (!transporter) {
    console.log('Verification email skipped - SMTP not configured');
    return;
  }

  const verifyUrl = `${process.env.APP_URL}/verify-email?token=${verificationToken}`;
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #0ea5e9;">Welcome to DoConnect!</h2>
      <p>Thank you for registering. Please verify your email address to get started.</p>
      <p><a href="${verifyUrl}" style="background-color: #0ea5e9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Verify Email</a></p>
      <p style="color: #888; margin-top: 20px;">This link will expire in 24 hours.</p>
      <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
      <p style="color: #888; font-size: 12px;">This is an automated email from DoConnect</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'DoConnect <noreply@doconnect.com>',
      to: email,
      subject: 'Verify Your Email - DoConnect',
      html
    });
    console.log('Verification email sent to:', email);
  } catch (error) {
    console.error('Failed to send verification email:', error.message);
    throw error;
  }
};

module.exports = {
  notifyNewQuestion,
  notifyNewAnswer,
  sendPasswordResetEmail,
  sendVerificationEmail
};
