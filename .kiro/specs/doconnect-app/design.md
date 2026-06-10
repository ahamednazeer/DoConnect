# Design Document

## System Architecture

DoConnect follows a three-tier architecture:
- **Frontend**: Next.js 14+ application with App Router
- **Backend**: Node.js with Express.js RESTful API
- **Database**: MongoDB with Mongoose ODM

```
┌─────────────────────────────────────────────────────────────┐
│                       Frontend (Next.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Pages/     │  │  Components  │  │   Hooks      │      │
│  │   Routes     │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTP/HTTPS + WebSocket
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Express.js)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Controllers │  │  Services    │  │  Middleware  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │   Models     │  │   Routes     │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
                            ↓ MongoDB Driver
┌─────────────────────────────────────────────────────────────┐
│                      Database (MongoDB)                      │
│  Collections: users, questions, answers, comments,          │
│               likes, chats, tokens_blacklist                 │
└─────────────────────────────────────────────────────────────┘
```

## Data Models

### User Model
```typescript
interface User {
  _id: ObjectId;
  username: string;           // max 50 characters, unique, case-insensitive
  email: string;              // max 255 characters, unique, RFC 5322 compliant
  passwordHash: string;       // bcrypt hash with cost factor 10
  role: 'User' | 'Admin';
  isActive: boolean;          // false when deactivated
  createdAt: Date;
  updatedAt: Date;
}

// Indexes:
// - { email: 1 } unique
// - { username: 1 } unique
```

### Question Model
```typescript
interface Question {
  _id: ObjectId;
  title: string;              // 1-200 characters
  content: string;            // 1-10000 characters
  author: ObjectId;           // ref: User
  approvalStatus: 'pending' | 'approved' | 'rejected';
  status: 'active' | 'resolved';
  tags?: string[];
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Indexes:
// - { title: 'text', content: 'text' } for search
// - { approvalStatus: 1, createdAt: -1 }
// - { author: 1, createdAt: -1 }
// - { status: 1 }
```

### Answer Model
```typescript
interface Answer {
  _id: ObjectId;
  content: string;            // 1-10000 characters
  questionId: ObjectId;       // ref: Question
  author: ObjectId;           // ref: User
  approvalStatus: 'pending' | 'approved' | 'rejected';
  likeCount: number;          // default 0
  createdAt: Date;
  updatedAt: Date;
}

// Indexes:
// - { questionId: 1, createdAt: 1 }
// - { author: 1, createdAt: -1 }
// - { approvalStatus: 1 }
```

### Comment Model
```typescript
interface Comment {
  _id: ObjectId;
  content: string;            // 1-5000 characters
  answerId: ObjectId;         // ref: Answer
  author: ObjectId;           // ref: User
  createdAt: Date;
  updatedAt: Date;
}

// Indexes:
// - { answerId: 1, createdAt: 1 }
// - { author: 1 }
```

### Like Model
```typescript
interface Like {
  _id: ObjectId;
  answerId: ObjectId;         // ref: Answer
  userId: ObjectId;           // ref: User
  createdAt: Date;
}

// Indexes:
// - { answerId: 1, userId: 1 } unique compound
// - { answerId: 1 }
```

### Chat Model
```typescript
interface ChatMessage {
  _id: ObjectId;
  senderId: ObjectId;         // ref: User
  recipientId: ObjectId;      // ref: User
  content: string;            // 1-5000 characters
  isDelivered: boolean;
  isRead: boolean;
  createdAt: Date;
}

// Indexes:
// - { senderId: 1, recipientId: 1, createdAt: -1 }
// - { recipientId: 1, isDelivered: 1 }
```

### TokenBlacklist Model
```typescript
interface TokenBlacklist {
  _id: ObjectId;
  token: string;              // JWT token
  expiresAt: Date;
  createdAt: Date;
}

// Indexes:
// - { token: 1 } unique
// - { expiresAt: 1 } with TTL
```

## API Endpoints

### Authentication Endpoints
```
POST   /api/auth/register       - Register new user
POST   /api/auth/login          - Login user
POST   /api/auth/logout         - Logout user (requires auth)
GET    /api/auth/me             - Get current user (requires auth)
```

### Question Endpoints
```
POST   /api/questions           - Create question (requires auth)
GET    /api/questions           - List approved questions (paginated)
GET    /api/questions/search    - Search questions
GET    /api/questions/:id       - Get single question
PATCH  /api/questions/:id       - Update question (admin only)
DELETE /api/questions/:id       - Delete question (admin only)
```

### Answer Endpoints
```
POST   /api/questions/:id/answers      - Create answer (requires auth)
GET    /api/questions/:id/answers      - List approved answers for question
DELETE /api/answers/:id                - Delete answer (admin only)
```

### Admin Approval Endpoints
```
GET    /api/admin/pending              - List pending content (admin only)
PATCH  /api/admin/questions/:id/approve - Approve question (admin only)
PATCH  /api/admin/questions/:id/reject  - Reject question (admin only)
PATCH  /api/admin/answers/:id/approve   - Approve answer (admin only)
PATCH  /api/admin/answers/:id/reject    - Reject answer (admin only)
PATCH  /api/admin/questions/:id/close   - Close discussion (admin only)
PATCH  /api/admin/questions/:id/reopen  - Reopen discussion (admin only)
```

### User Management Endpoints (Admin)
```
GET    /api/admin/users                - List all users (admin only)
GET    /api/admin/users/:id            - Get user details (admin only)
PATCH  /api/admin/users/:id            - Update user (admin only)
PATCH  /api/admin/users/:id/deactivate - Deactivate user (admin only)
PATCH  /api/admin/users/:id/activate   - Activate user (admin only)
```

### Like & Comment Endpoints
```
POST   /api/answers/:id/like           - Toggle like on answer (requires auth)
GET    /api/answers/:id/comments       - Get comments for answer
POST   /api/answers/:id/comments       - Add comment to answer (requires auth)
```

### Chat Endpoints
```
GET    /api/chat/conversations         - List user's conversations (requires auth)
GET    /api/chat/:userId               - Get chat history with user (requires auth)
POST   /api/chat/:userId               - Send message to user (requires auth)
```

### WebSocket Events (Chat)
```
connect                    - Establish WebSocket connection
message:send               - Send real-time message
message:received           - Receive real-time message
user:online                - User comes online
user:offline               - User goes offline
```

## Component Architecture (Frontend)

### Page Structure
```
app/
├── layout.tsx                    # Root layout
├── page.tsx                      # Landing/Login page
├── signup/
│   └── page.tsx                  # Registration page
├── dashboard/
│   └── page.tsx                  # User dashboard (question feed)
├── questions/
│   ├── page.tsx                  # Browse questions
│   ├── [id]/
│   │   └── page.tsx              # Question detail with answers
│   └── new/
│       └── page.tsx              # Ask question form
├── chat/
│   └── page.tsx                  # Chat interface
├── profile/
│   └── page.tsx                  # User profile
└── admin/
    ├── layout.tsx                # Admin layout
    ├── dashboard/
    │   └── page.tsx              # Admin dashboard
    ├── users/
    │   └── page.tsx              # User management
    ├── pending/
    │   └── page.tsx              # Approval queue
    └── content/
        └── page.tsx              # Content management
```

### Shared Components
```
components/
├── layout/
│   ├── Header.tsx                # Top navigation bar
│   ├── Sidebar.tsx               # Side navigation
│   └── Footer.tsx                # Footer
├── auth/
│   ├── LoginForm.tsx             # Login form
│   ├── SignupForm.tsx            # Registration form
│   └── ProtectedRoute.tsx        # Auth guard
├── questions/
│   ├── QuestionCard.tsx          # Question list item
│   ├── QuestionDetail.tsx        # Full question view
│   ├── QuestionForm.tsx          # Ask/Edit question
│   └── SearchBar.tsx             # Question search
├── answers/
│   ├── AnswerList.tsx            # List of answers
│   ├── AnswerCard.tsx            # Single answer
│   ├── AnswerForm.tsx            # Submit answer
│   └── LikeButton.tsx            # Like toggle
├── comments/
│   ├── CommentList.tsx           # List of comments
│   ├── CommentCard.tsx           # Single comment
│   └── CommentForm.tsx           # Add comment
├── chat/
│   ├── ChatList.tsx              # Conversation list
│   ├── ChatWindow.tsx            # Chat messages
│   └── MessageInput.tsx          # Send message
├── admin/
│   ├── PendingQueue.tsx          # Approval queue
│   ├── UserTable.tsx             # User list
│   └── ApprovalActions.tsx       # Approve/reject buttons
└── ui/
    ├── Button.tsx                # Button component
    ├── Input.tsx                 # Input field
    ├── Card.tsx                  # Card wrapper
    ├── Badge.tsx                 # Status badge
    ├── Modal.tsx                 # Modal dialog
    └── Toast.tsx                 # Notification toast
```

## Backend Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts           # MongoDB connection
│   │   ├── env.ts                # Environment variables
│   │   └── jwt.ts                # JWT configuration
│   ├── models/
│   │   ├── User.ts               # User model
│   │   ├── Question.ts           # Question model
│   │   ├── Answer.ts             # Answer model
│   │   ├── Comment.ts            # Comment model
│   │   ├── Like.ts               # Like model
│   │   ├── Chat.ts               # Chat model
│   │   └── TokenBlacklist.ts     # Token blacklist model
│   ├── controllers/
│   │   ├── authController.ts     # Authentication logic
│   │   ├── questionController.ts # Question CRUD
│   │   ├── answerController.ts   # Answer CRUD
│   │   ├── adminController.ts    # Admin operations
│   │   ├── userController.ts     # User operations
│   │   ├── likeController.ts     # Like/unlike
│   │   ├── commentController.ts  # Comment CRUD
│   │   └── chatController.ts     # Chat operations
│   ├── services/
│   │   ├── authService.ts        # Auth business logic
│   │   ├── emailService.ts       # Email notifications
│   │   ├── questionService.ts    # Question business logic
│   │   ├── answerService.ts      # Answer business logic
│   │   └── chatService.ts        # Chat business logic
│   ├── middleware/
│   │   ├── auth.ts               # JWT authentication
│   │   ├── authorize.ts          # Role-based authorization
│   │   ├── validate.ts           # Input validation
│   │   ├── errorHandler.ts       # Global error handler
│   │   └── rateLimit.ts          # Rate limiting
│   ├── routes/
│   │   ├── authRoutes.ts         # Auth endpoints
│   │   ├── questionRoutes.ts     # Question endpoints
│   │   ├── answerRoutes.ts       # Answer endpoints
│   │   ├── adminRoutes.ts        # Admin endpoints
│   │   ├── userRoutes.ts         # User endpoints
│   │   ├── likeRoutes.ts         # Like endpoints
│   │   ├── commentRoutes.ts      # Comment endpoints
│   │   └── chatRoutes.ts         # Chat endpoints
│   ├── utils/
│   │   ├── validators.ts         # Validation schemas
│   │   ├── logger.ts             # Logging utility
│   │   └── helpers.ts            # Helper functions
│   ├── websocket/
│   │   └── chatSocket.ts         # WebSocket handler
│   └── server.ts                 # Express app setup
├── .env.example                  # Environment template
├── package.json
└── tsconfig.json
```

## Authentication Flow

```
┌─────────┐                                           ┌─────────┐
│ Client  │                                           │ Server  │
└────┬────┘                                           └────┬────┘
     │                                                      │
     │  POST /api/auth/register                            │
     │  {username, email, password, role}                  │
     ├────────────────────────────────────────────────────>│
     │                                                      │
     │                          Validate inputs            │
     │                          Hash password (bcrypt)     │
     │                          Create user in DB          │
     │                                                      │
     │  HTTP 201 {userId, username}                        │
     │<────────────────────────────────────────────────────┤
     │                                                      │
     │  POST /api/auth/login                               │
     │  {email, password}                                  │
     ├────────────────────────────────────────────────────>│
     │                                                      │
     │                          Validate credentials       │
     │                          Check isActive             │
     │                          Generate JWT (3600s)       │
     │                                                      │
     │  HTTP 200 {token, userId, username, role}           │
     │<────────────────────────────────────────────────────┤
     │                                                      │
     │  [Store token in localStorage]                      │
     │                                                      │
     │  GET /api/questions                                 │
     │  Authorization: Bearer <token>                      │
     ├────────────────────────────────────────────────────>│
     │                                                      │
     │                          Verify JWT                 │
     │                          Check blacklist            │
     │                          Attach user to request     │
     │                          Process request            │
     │                                                      │
     │  HTTP 200 {questions: [...]}                        │
     │<────────────────────────────────────────────────────┤
     │                                                      │
     │  POST /api/auth/logout                              │
     │  Authorization: Bearer <token>                      │
     ├────────────────────────────────────────────────────>│
     │                                                      │
     │                          Add token to blacklist     │
     │                          Set expiry (3600s)         │
     │                                                      │
     │  HTTP 200 {message: "Logout successful"}            │
     │<────────────────────────────────────────────────────┤
     │                                                      │
     │  [Remove token from localStorage]                   │
     │                                                      │
```

## Content Approval Workflow

```
┌──────┐        ┌──────────┐        ┌───────┐        ┌──────┐
│ User │        │  System  │        │ Email │        │Admin │
└──┬───┘        └────┬─────┘        └───┬───┘        └──┬───┘
   │                 │                  │               │
   │ Create Question │                  │               │
   ├────────────────>│                  │               │
   │                 │                  │               │
   │      Save with  │                  │               │
   │  status=pending │                  │               │
   │                 │                  │               │
   │                 │ Send Notification│               │
   │                 ├─────────────────>│               │
   │                 │                  │               │
   │                 │                  │ Email to Admin│
   │                 │                  ├──────────────>│
   │                 │                  │               │
   │  "Pending       │                  │               │
   │   approval"     │                  │               │
   │<────────────────┤                  │               │
   │                 │                  │  View Queue   │
   │                 │                  │<──────────────┤
   │                 │                  │               │
   │                 │  Approve/Reject  │               │
   │                 │<─────────────────────────────────┤
   │                 │                  │               │
   │   Update status │                  │               │
   │   Make visible  │                  │               │
   │   (if approved) │                  │               │
   │                 │                  │               │
   │  Notification   │                  │               │
   │  (if rejected)  │                  │               │
   │<────────────────┤                  │               │
   │                 │                  │               │
```

## Real-time Chat Architecture

```
┌─────────────┐                              ┌─────────────┐
│  User A     │                              │  User B     │
│  (Browser)  │                              │  (Browser)  │
└──────┬──────┘                              └──────┬──────┘
       │                                            │
       │ WebSocket Connect                         │
       │ ws://server/chat?token=<jwt>              │
       ├──────────────────┐                        │
       │                  │                        │
       │            ┌─────▼──────┐                 │
       │            │   Server   │                 │
       │            │  WebSocket │                 │
       │            │   Handler  │                 │
       │            └─────┬──────┘                 │
       │                  │                        │
       │                  │◄───────────────────────┤
       │                  │  WebSocket Connect     │
       │                  │  ws://server/chat?token=<jwt>
       │                  │                        │
       │  Send Message    │                        │
       │  {to: userB,     │                        │
       │   content: "Hi"} │                        │
       ├─────────────────>│                        │
       │                  │                        │
       │           Save to MongoDB                 │
       │           Emit to userB socket            │
       │                  │                        │
       │                  │  Deliver Message       │
       │                  │  {from: userA,         │
       │                  │   content: "Hi"}       │
       │                  ├───────────────────────>│
       │                  │                        │
       │                  │  Read Receipt          │
       │                  │<───────────────────────┤
       │                  │                        │
       │  Delivery Status │                        │
       │<─────────────────┤                        │
       │                  │                        │
```

## Security Measures

### Password Security
- Bcrypt hashing with cost factor 10
- Minimum 8 characters, maximum 128 characters
- Must contain uppercase, lowercase, digit, and special character
- Password never stored in plain text or returned in API responses

### JWT Token Security
- Signed with HS256 algorithm using secure secret (min 256 bits)
- Expiration time: 3600 seconds (1 hour)
- Token blacklist for logout functionality
- Tokens transmitted via Authorization header (Bearer scheme)
- Token validation on every protected endpoint

### Input Validation
- All inputs validated using Joi or express-validator
- SQL injection prevention (MongoDB parameterized queries)
- XSS prevention (content sanitization)
- CSRF protection for state-changing operations
- Rate limiting on authentication endpoints (5 attempts per 15 minutes)

### Authorization
- Role-based access control (User vs Admin)
- JWT payload contains user ID and role
- Middleware checks role before admin operations
- Users can only modify their own content (except admins)

### Database Security
- MongoDB connection with authentication
- Connection string stored in environment variables
- Write concern "majority" for data durability
- Indexes for performance and uniqueness constraints
- No sensitive data in logs

## Email Notification System

### Configuration
- Service: SMTP (configurable provider: Gmail, SendGrid, etc.)
- Environment variables:
  - SMTP_HOST
  - SMTP_PORT
  - SMTP_USER
  - SMTP_PASSWORD
  - SMTP_FROM_EMAIL

### Email Templates

#### New Question Notification (to Admins)
```
Subject: [DoConnect] New Question Pending Approval

A new question has been submitted and requires your review.

Question: {question.title}
Author: {user.username}
Preview: {question.content.substring(0, 200)}...

View and approve: {FRONTEND_URL}/admin/pending?id={question._id}

---
DoConnect Admin System
```

#### New Answer Notification (to Admins)
```
Subject: [DoConnect] New Answer Pending Approval

A new answer has been submitted and requires your review.

Question: {question.title}
Answer Author: {user.username}
Preview: {answer.content.substring(0, 200)}...

View and approve: {FRONTEND_URL}/admin/pending?id={answer._id}

---
DoConnect Admin System
```

#### Content Rejected Notification (to Author)
```
Subject: [DoConnect] Your Content Requires Revision

Your {type} has been reviewed and requires revision before approval.

{type === 'question' ? 'Question' : 'Answer'}: {content.title || content.content.substring(0, 100)}

Please review our community guidelines and resubmit.

---
DoConnect Team
```

### Email Service Implementation
- Asynchronous sending (non-blocking)
- Retry logic (3 attempts with exponential backoff)
- Error logging (does not fail the main operation)
- Queue system for bulk emails (optional: Bull/Redis)

## Performance Optimization

### Database
- Indexes on frequently queried fields
- Compound indexes for complex queries
- Text indexes for search functionality
- Connection pooling (min: 5, max: 50, timeout: 30s)
- Query result pagination (50 questions, 100 answers per page)

### Frontend
- Code splitting with Next.js dynamic imports
- Image optimization with next/image
- Static page generation where applicable
- Client-side caching with React Query or SWR
- Debounced search input (300ms delay)

### API
- Response compression (gzip)
- HTTP caching headers
- Rate limiting (100 requests per 15 minutes per IP)
- Query timeout (5 seconds for search)

### WebSocket
- Connection pooling
- Message queuing for offline users
- Heartbeat/ping for connection health
- Automatic reconnection on disconnect

## Error Handling

### Standard Error Response Format
```json
{
  "error": {
    "code": 400,
    "message": "Validation error",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

### HTTP Status Codes
- 200: Success
- 201: Created
- 400: Bad Request (validation errors)
- 401: Unauthorized (invalid/missing token)
- 403: Forbidden (insufficient permissions)
- 404: Not Found
- 409: Conflict (duplicate resource)
- 500: Internal Server Error
- 504: Gateway Timeout (operation exceeded time limit)

### Frontend Error Handling
- Global error boundary for React crashes
- Toast notifications for user-facing errors
- Retry logic for failed API calls
- Fallback UI for loading/error states
- Logging to console in development

## Testing Strategy

### Backend Testing
- Unit tests for services and utilities (Jest)
- Integration tests for API endpoints (Supertest)
- Database tests with in-memory MongoDB
- JWT token validation tests
- Email service mocking

### Frontend Testing
- Component tests (React Testing Library)
- Integration tests for user flows
- E2E tests for critical paths (Playwright)
- Accessibility testing (axe-core)

### Test Coverage Goals
- Backend: 80% code coverage
- Frontend: 70% component coverage
- 100% coverage for authentication/authorization

## Deployment

### Environment Variables
```
# Backend
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://...
JWT_SECRET=<secure-random-256-bit-string>
JWT_EXPIRATION=3600
BCRYPT_ROUNDS=10
FRONTEND_URL=https://doconnect.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=notifications@doconnect.com
SMTP_PASSWORD=<app-password>
SMTP_FROM=DoConnect <noreply@doconnect.com>

# Frontend
NEXT_PUBLIC_API_URL=https://api.doconnect.com
NEXT_PUBLIC_WS_URL=wss://api.doconnect.com
```

### Docker Configuration
```yaml
# docker-compose.yml
version: '3.8'
services:
  mongodb:
    image: mongo:7
    volumes:
      - mongo-data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
  
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      MONGODB_URI: mongodb://admin:${MONGO_PASSWORD}@mongodb:27017
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - mongodb
  
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://backend:5000/api

volumes:
  mongo-data:
```

### CI/CD Pipeline
1. Code push to repository
2. Run linters (ESLint, Prettier)
3. Run tests (Jest, Playwright)
4. Build Docker images
5. Push to container registry
6. Deploy to staging environment
7. Run smoke tests
8. Deploy to production (manual approval)
9. Monitor error rates and performance

## Monitoring & Logging

### Backend Logging
- Winston for structured logging
- Log levels: error, warn, info, debug
- Log format: JSON with timestamp, level, message, metadata
- Log to console (development) and files/service (production)

### Metrics to Track
- API response times
- Error rates by endpoint
- Database query performance
- WebSocket connection count
- Email delivery success rate
- User registration/login trends
- Content creation/approval rates

### Alerts
- High error rate (>5% of requests)
- Database connection failures
- Email service failures
- High response times (>2s average)
- Low disk space
- High memory usage

