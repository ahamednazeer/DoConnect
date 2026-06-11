# DoConnect - Question & Answer Platform

[![Node.js](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.x-black.svg)](https://nextjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green.svg)](https://www.mongodb.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)](https://www.docker.com/)

A feature-rich Q&A platform with real-time chat, notifications, reputation system, and comprehensive content moderation.

## 🚀 Quick Start with Docker

### Development
```bash
docker-compose -f docker-compose.dev.yml up -d
```
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

### Production
```bash
cp .env.example .env  # Configure your environment
docker-compose -f docker-compose.prod.yml up -d
```

📖 **See [DOCKER_GUIDE.md](./DOCKER_GUIDE.md) for complete Docker documentation**

---

## Features

### User Features
- Register, login, and logout
- Ask questions with **Markdown editor** and syntax highlighting
- **Upload images** in questions and profile avatars
- **Vote on questions** (upvote/downvote system)
- Search questions with full-text search
- Answer questions (active discussions only)
- Like and comment on answers
- Real-time chat with other users
- Toast notifications for all actions
- Bookmark questions
- Follow other users

### Admin Features
- User management (CRUD operations)
- Content approval workflow
- Question and answer moderation
- Delete inappropriate content
- Close/reopen discussion threads
- Email notifications for new content
- Statistics dashboard

## Tech Stack

### Frontend
- Next.js 16 with App Router
- TypeScript
- Tailwind CSS
- Socket.io Client
- React Markdown with syntax highlighting
- React Hot Toast for notifications
- Custom design system

### Backend
- Node.js & Express.js
- MongoDB with Mongoose
- JWT Authentication
- Socket.io for real-time chat
- Bcrypt for password hashing
- Multer for file uploads

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (v5.0 or higher)
- npm or yarn

## Installation

### 1. Clone the repository
```bash
cd DoConnect
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Configure Backend Environment
Create a `.env` file in the `backend` directory:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/doconnect
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=3600

# SMTP Configuration (optional - for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=DoConnect <noreply@doconnect.com>

APP_URL=http://localhost:3000
```

### 4. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 5. Configure Frontend Environment
The `.env.local` file should already exist in the `frontend` directory with:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_WS_URL=http://localhost:5000
```

## Running the Application

### 1. Start MongoDB
Make sure MongoDB is running on your system:
```bash
# Windows (if installed as service)
net start MongoDB

# macOS/Linux
mongod
```

### 2. Start Backend Server
```bash
cd backend
npm run dev
```
The backend will run on http://localhost:5000

### 3. Start Frontend Development Server
```bash
cd frontend
npm run dev
```
The frontend will run on http://localhost:3000

## Default User Accounts

After starting the application, register your first user:
- Regular User: Choose role "User" during signup
- Admin User: Choose role "Admin" during signup

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Questions
- `POST /api/questions` - Create question (authenticated)
- `GET /api/questions` - Get all approved questions
- `GET /api/questions/search?q=query` - Search questions
- `GET /api/questions/:id` - Get question with answers

### Answers
- `POST /api/answers` - Create answer (authenticated)
- `POST /api/answers/:id/like` - Like answer
- `DELETE /api/answers/:id/like` - Unlike answer
- `GET /api/answers/:id/comments` - Get comments
- `POST /api/answers/:id/comments` - Add comment

### Chat
- `GET /api/chat/conversations` - Get conversations
- `GET /api/chat/messages/:userId` - Get messages with user

### Admin (Admin role required)
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:id` - Update user
- `GET /api/admin/approval-queue` - Get pending content
- `PATCH /api/admin/questions/:id/approval` - Approve/reject question
- `PATCH /api/admin/answers/:id/approval` - Approve/reject answer
- `DELETE /api/admin/questions/:id` - Delete question
- `DELETE /api/admin/answers/:id` - Delete answer
- `PATCH /api/admin/questions/:id/resolve` - Mark as resolved

## Socket.io Events

### Client → Server
- `send_message` - Send chat message
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `message_read` - Mark message as read

### Server → Client
- `new_message` - Receive new message
- `message_sent` - Message sent confirmation
- `queued_messages` - Receive offline messages
- `user_typing` - User is typing
- `user_stopped_typing` - User stopped typing

## Project Structure

```
DoConnect/
├── frontend/
│   ├── app/                    # Next.js pages
│   │   ├── page.tsx           # Login page
│   │   ├── signup/            # Registration
│   │   ├── dashboard/         # Main dashboard
│   │   ├── questions/         # Questions list & detail
│   │   ├── chat/              # Chat interface
│   │   ├── profile/           # User profile
│   │   └── admin/             # Admin dashboard
│   ├── components/            # React components
│   ├── lib/                   # Utilities
│   │   ├── api.ts            # API client
│   │   └── socket.ts         # Socket.io client
│   └── app/globals.css       # Global styles
│
├── backend/
│   ├── config/               # Configuration
│   │   ├── database.js      # MongoDB connection
│   │   └── socket.js        # Socket.io setup
│   ├── models/              # Mongoose models
│   ├── controllers/         # Route controllers
│   ├── routes/              # Express routes
│   ├── middleware/          # Custom middleware
│   └── server.js           # Main server file
│
└── README.md
```

## Development Notes

### Content Approval Workflow
- All questions and answers are created with status "pending"
- Admin must approve content before it becomes visible
- Email notifications sent to admins for new content (if configured)

### Real-time Chat
- Uses Socket.io for WebSocket communication
- Messages queued for offline users
- Typing indicators supported
- Read receipts implemented

### Security Features
- JWT-based authentication with token blacklist
- Password hashing with bcrypt (cost factor 10)
- Role-based access control
- Input validation on all endpoints
- CORS protection

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check connection string in `.env`
- Verify MongoDB port (default: 27017)

### Port Already in Use
- Backend: Change `PORT` in `backend/.env`
- Frontend: Next.js will prompt for alternative port

### Socket.io Connection Failed
- Check firewall settings
- Verify WS_URL in frontend `.env.local`
- Ensure backend server is running

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.
