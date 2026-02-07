# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

Most endpoints require authentication. Include JWT token in headers:
```
Authorization: Bearer <your-jwt-token>
```

---

## 🔐 Authentication Endpoints

### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "displayName": "John Doe" // optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "displayName": "John Doe",
    "photoURL": null,
    "provider": "local",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "token": "jwt-token"
}
```

---

### Login
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "user": { /* user object */ },
  "token": "jwt-token"
}
```

---

### Get Current User
```http
GET /auth/me
```
🔒 **Requires Authentication**

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "displayName": "John Doe",
    "photoURL": null,
    "provider": "local",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Google OAuth
```http
GET /auth/google
```
Redirects to Google OAuth consent screen.

**Callback:**
```http
GET /auth/google/callback
```
Redirects to frontend with token.

---

## 🏘️ Community Endpoints

### Create Community
```http
POST /communities
```
🔒 **Requires Authentication**

**Request Body:**
```json
{
  "name": "programming",
  "privacyType": "public", // "public" | "restricted" | "private"
  "imageURL": "https://example.com/image.jpg" // optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "Community created successfully",
  "community": {
    "id": "uuid",
    "name": "programming",
    "creatorId": "uuid",
    "numberOfMembers": 1,
    "privacyType": "public",
    "imageURL": null,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Get All Communities
```http
GET /communities?page=1&limit=10&search=programming
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search by community name

**Response:**
```json
{
  "success": true,
  "communities": [
    {
      "id": "uuid",
      "name": "programming",
      "numberOfMembers": 1500,
      "privacyType": "public",
      "imageURL": null,
      "creator": {
        "id": "uuid",
        "displayName": "John Doe",
        "photoURL": null
      },
      "_count": {
        "posts": 250
      }
    }
  ],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

---

### Get User's Communities
```http
GET /communities/my
```
🔒 **Requires Authentication**

**Response:**
```json
{
  "success": true,
  "communities": [
    {
      "id": "uuid",
      "name": "programming",
      "isModerator": true,
      // ... community details
    }
  ]
}
```

---

### Get Community Details
```http
GET /communities/:communityId
```

**Response:**
```json
{
  "success": true,
  "community": {
    "id": "uuid",
    "name": "programming",
    "numberOfMembers": 1500,
    "privacyType": "public",
    "imageURL": null,
    "isJoined": true,
    "isModerator": false,
    "creator": {
      "id": "uuid",
      "displayName": "John Doe"
    },
    "_count": {
      "posts": 250,
      "snippets": 1500
    }
  }
}
```

---

### Join Community
```http
POST /communities/:communityId/join
```
🔒 **Requires Authentication**

**Response:**
```json
{
  "success": true,
  "message": "Successfully joined community"
}
```

---

### Leave Community
```http
POST /communities/:communityId/leave
```
🔒 **Requires Authentication**

**Response:**
```json
{
  "success": true,
  "message": "Successfully left community"
}
```

---

## 📝 Post Endpoints

### Create Post
```http
POST /posts
Content-Type: multipart/form-data
```
🔒 **Requires Authentication**

**Form Data:**
```
title: "My First Post"
body: "This is the post content"
communityId: "uuid"
image: [file] // optional
```

**Response:**
```json
{
  "success": true,
  "message": "Post created successfully",
  "post": {
    "id": "uuid",
    "title": "My First Post",
    "body": "This is the post content",
    "communityId": "uuid",
    "creatorId": "uuid",
    "userDisplayText": "John Doe",
    "numberOfComments": 0,
    "voteStatus": 0,
    "imageURL": "http://localhost:5000/uploads/image.jpg",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Get All Posts
```http
GET /posts?page=1&limit=10
```

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page

**Response:**
```json
{
  "success": true,
  "posts": [
    {
      "id": "uuid",
      "title": "My First Post",
      "voteStatus": 15,
      "numberOfComments": 5,
      "creator": {
        "id": "uuid",
        "displayName": "John Doe"
      },
      "community": {
        "id": "uuid",
        "name": "programming"
      },
      "currentUserVoteStatus": {
        "id": "uuid",
        "voteValue": 1
      }
    }
  ],
  "pagination": {
    "total": 500,
    "page": 1,
    "limit": 10,
    "totalPages": 50
  }
}
```

---

### Get Community Posts
```http
GET /posts/community/:communityId?page=1&limit=10
```

Same response format as Get All Posts.

---

### Get Post Details
```http
GET /posts/:postId
```

**Response:**
```json
{
  "success": true,
  "post": {
    "id": "uuid",
    "title": "My First Post",
    "body": "This is the post content",
    "voteStatus": 15,
    "numberOfComments": 5,
    "imageURL": "http://localhost:5000/uploads/image.jpg",
    "creator": {
      "id": "uuid",
      "displayName": "John Doe",
      "photoURL": null
    },
    "community": {
      "id": "uuid",
      "name": "programming"
    },
    "currentUserVoteStatus": {
      "id": "uuid",
      "voteValue": 1
    }
  }
}
```

---

### Update Post
```http
PUT /posts/:postId
```
🔒 **Requires Authentication** (must be post creator)

**Request Body:**
```json
{
  "title": "Updated Title", // optional
  "body": "Updated content" // optional
}
```

---

### Delete Post
```http
DELETE /posts/:postId
```
🔒 **Requires Authentication** (must be post creator)

---

### Vote on Post
```http
POST /posts/:postId/vote
```
🔒 **Requires Authentication**

**Request Body:**
```json
{
  "voteValue": 1 // 1 for upvote, -1 for downvote, 0 to remove vote
}
```

**Response:**
```json
{
  "success": true,
  "message": "Vote added",
  "voteStatus": 16
}
```

---

## 💬 Comment Endpoints

### Create Comment
```http
POST /comments
```
🔒 **Requires Authentication**

**Request Body:**
```json
{
  "postId": "uuid",
  "text": "Great post!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Comment created successfully",
  "comment": {
    "id": "uuid",
    "postId": "uuid",
    "text": "Great post!",
    "voteStatus": 0,
    "creatorUsername": "John Doe",
    "creator": {
      "id": "uuid",
      "displayName": "John Doe"
    }
  }
}
```

---

### Get Post Comments
```http
GET /comments/post/:postId
```

**Response:**
```json
{
  "success": true,
  "comments": [
    {
      "id": "uuid",
      "text": "Great post!",
      "voteStatus": 5,
      "creator": {
        "id": "uuid",
        "displayName": "John Doe"
      },
      "currentUserVote": {
        "id": "uuid",
        "voteValue": 1
      }
    }
  ]
}
```

---

### Update Comment
```http
PUT /comments/:commentId
```
🔒 **Requires Authentication** (must be comment creator)

**Request Body:**
```json
{
  "text": "Updated comment text"
}
```

---

### Delete Comment
```http
DELETE /comments/:commentId
```
🔒 **Requires Authentication** (must be comment creator)

---

### Vote on Comment
```http
POST /comments/:commentId/vote
```
🔒 **Requires Authentication**

**Request Body:**
```json
{
  "voteValue": 1 // 1 for upvote, -1 for downvote, 0 to remove vote
}
```

---

## 👤 User Endpoints

### Get User Profile
```http
GET /users/:userId
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "displayName": "John Doe",
    "photoURL": null,
    "provider": "local",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "_count": {
      "posts": 10,
      "comments": 25,
      "communities": 3,
      "snippets": 5
    }
  }
}
```

---

### Update User Profile
```http
PUT /users/profile
```
🔒 **Requires Authentication**

**Request Body:**
```json
{
  "displayName": "Jane Doe", // optional
  "photoURL": "https://example.com/photo.jpg" // optional
}
```

---

## ❌ Error Responses

All endpoints may return error responses in this format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [ /* validation errors if applicable */ ]
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error
