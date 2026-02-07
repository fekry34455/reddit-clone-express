# Reddit Clone - Express + PostgreSQL + Prisma

A full-featured Reddit clone backend built with Express.js, PostgreSQL, and Prisma ORM. Migrated from Firebase to a traditional REST API architecture.

## 🚀 Features

- **Authentication**
  - Local authentication (email/password) with JWT
  - Google OAuth integration
  - Secure password hashing with bcrypt

- **Communities**
  - Create, join, and leave communities
  - Public, restricted, and private community types
  - Community moderation system

- **Posts**
  - Create, read, update, and delete posts
  - Image upload support
  - Upvote/downvote system
  - Post pagination

- **Comments**
  - Create, update, and delete comments
  - Upvote/downvote system
  - Nested comments support

- **User Profiles**
  - View user profiles
  - Update profile information
  - Track user activity

## 📋 Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd reddit-clone-express
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up PostgreSQL

Create a new PostgreSQL database:

```sql
CREATE DATABASE reddit_clone;
```

### 4. Configure environment variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Update `.env` with your configuration:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/reddit_clone?schema=public"
JWT_SECRET=your-super-secret-jwt-key
SESSION_SECRET=your-super-secret-session-key
PORT=5000
```

### 5. Run Prisma migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 6. Start the development server

```bash
npm run dev
```

The server will start at `http://localhost:5000`

## 📁 Project Structure

```
reddit-clone-express/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── config/
│   │   ├── passport.config.ts # Passport strategies
│   │   └── multer.config.ts   # File upload config
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── community.controller.ts
│   │   ├── post.controller.ts
│   │   ├── comment.controller.ts
│   │   └── user.controller.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── notFound.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── community.routes.ts
│   │   ├── post.routes.ts
│   │   ├── comment.routes.ts
│   │   └── user.routes.ts
│   ├── lib/
│   │   └── prisma.ts          # Prisma client
│   └── server.ts              # Express app
├── uploads/                   # Uploaded files
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## 🔑 API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `GET /api/auth/google` - Google OAuth login
- `GET /api/auth/google/callback` - Google OAuth callback

### Communities

- `POST /api/communities` - Create community
- `GET /api/communities` - Get all communities (paginated)
- `GET /api/communities/my` - Get user's communities
- `GET /api/communities/:communityId` - Get community details
- `PUT /api/communities/:communityId` - Update community
- `POST /api/communities/:communityId/join` - Join community
- `POST /api/communities/:communityId/leave` - Leave community

### Posts

- `POST /api/posts` - Create post (with optional image)
- `GET /api/posts` - Get all posts (paginated)
- `GET /api/posts/community/:communityId` - Get community posts
- `GET /api/posts/:postId` - Get post details
- `PUT /api/posts/:postId` - Update post
- `DELETE /api/posts/:postId` - Delete post
- `POST /api/posts/:postId/vote` - Vote on post

### Comments

- `POST /api/comments` - Create comment
- `GET /api/comments/post/:postId` - Get post comments
- `PUT /api/comments/:commentId` - Update comment
- `DELETE /api/comments/:commentId` - Delete comment
- `POST /api/comments/:commentId/vote` - Vote on comment

### Users

- `GET /api/users/:userId` - Get user profile
- `PUT /api/users/profile` - Update user profile

## 🔒 Authentication

All protected routes require a JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 📊 Database Schema

The application uses Prisma ORM with the following models:

- **User** - User accounts
- **Community** - Reddit-like communities
- **CommunitySnippet** - User-community membership
- **Post** - User posts
- **PostVote** - Post voting
- **Comment** - Post comments
- **CommentVote** - Comment voting

## 🎨 Frontend Integration

To integrate with a Next.js frontend:

1. Update `FRONTEND_URL` in `.env`
2. Configure CORS in `src/server.ts`
3. Use the API endpoints from your Next.js app
4. Handle authentication with JWT tokens

## 📝 Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio (GUI)

## 🔄 Migration from Firebase

This project was migrated from Firebase. Key differences:

| Feature | Firebase | Express + Prisma |
|---------|----------|------------------|
| Database | Firestore | PostgreSQL |
| Auth | Firebase Auth | JWT + Passport |
| File Storage | Firebase Storage | Local/S3 (via Multer) |
| Functions | Cloud Functions | Express Routes |
| Real-time | Firestore listeners | WebSockets (optional) |

## 🚀 Deployment

### Deploy to Heroku

1. Create a Heroku app
2. Add PostgreSQL addon
3. Set environment variables
4. Deploy:

```bash
git push heroku main
heroku run npm run prisma:migrate
```

### Deploy to Railway

1. Connect your GitHub repository
2. Add PostgreSQL database
3. Set environment variables
4. Railway will auto-deploy

### Deploy to VPS

1. Install Node.js and PostgreSQL
2. Clone repository
3. Install dependencies
4. Set up environment variables
5. Run migrations
6. Use PM2 for process management:

```bash
npm install -g pm2
pm2 start npm --name "reddit-api" -- start
```

## 🛡️ Security

- Passwords are hashed with bcrypt (10 rounds)
- JWT tokens for authentication
- CORS configured for specific origins
- SQL injection protection via Prisma
- Input validation with Zod
- File upload restrictions (size, type)

## 📚 Technologies

- **Express.js** - Web framework
- **TypeScript** - Type safety
- **Prisma** - ORM
- **PostgreSQL** - Database
- **Passport.js** - Authentication
- **JWT** - Token-based auth
- **Multer** - File uploads
- **Zod** - Validation
- **bcrypt** - Password hashing

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- Original Firebase project structure
- Reddit for inspiration
- Express.js community
- Prisma team
