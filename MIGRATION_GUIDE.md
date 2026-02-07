# Migration Guide: Firebase to Express + PostgreSQL

This guide will help you migrate your Reddit clone from Firebase to Express with PostgreSQL.

## 📊 Data Migration Overview

### Firebase Structure → PostgreSQL Tables

| Firebase Collection | PostgreSQL Table | Notes |
|-------------------|-----------------|-------|
| `users` | `users` | User authentication data |
| `communities` | `communities` | Community information |
| `users/{userId}/communitySnippets` | `community_snippets` | User-community membership |
| `posts` | `posts` | Post data |
| `posts/{postId}/votes` | `post_votes` | Post voting |
| `comments` | `comments` | Comment data |
| `comments/{commentId}/votes` | `comment_votes` | Comment voting |

---

## 🔄 Step-by-Step Migration

### Phase 1: Setup PostgreSQL Database

1. **Install PostgreSQL**
   ```bash
   # macOS
   brew install postgresql
   brew services start postgresql
   
   # Ubuntu/Debian
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   sudo systemctl start postgresql
   
   # Windows
   # Download from: https://www.postgresql.org/download/windows/
   ```

2. **Create Database**
   ```bash
   createdb reddit_clone
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env
   # Update DATABASE_URL in .env
   ```

4. **Run Prisma migrations**
   ```bash
   npm install
   npm run prisma:generate
   npm run prisma:migrate
   ```

---

### Phase 2: Export Firebase Data

Create a script to export your Firebase data:

```typescript
// scripts/export-firebase-data.ts
import * as admin from 'firebase-admin';
import * as fs from 'fs';

admin.initializeApp({
  credential: admin.credential.cert('./serviceAccountKey.json')
});

const db = admin.firestore();

async function exportData() {
  const data: any = {
    users: [],
    communities: [],
    communitySnippets: [],
    posts: [],
    postVotes: [],
    comments: [],
    commentVotes: []
  };

  // Export Users
  const usersSnapshot = await db.collection('users').get();
  usersSnapshot.forEach(doc => {
    data.users.push({ id: doc.id, ...doc.data() });
  });

  // Export Communities
  const communitiesSnapshot = await db.collection('communities').get();
  communitiesSnapshot.forEach(doc => {
    data.communities.push({ id: doc.id, ...doc.data() });
  });

  // Export Community Snippets
  for (const userDoc of usersSnapshot.docs) {
    const snippetsSnapshot = await db
      .collection(`users/${userDoc.id}/communitySnippets`)
      .get();
    
    snippetsSnapshot.forEach(snippetDoc => {
      data.communitySnippets.push({
        userId: userDoc.id,
        communityId: snippetDoc.id,
        ...snippetDoc.data()
      });
    });
  }

  // Export Posts
  const postsSnapshot = await db.collection('posts').get();
  postsSnapshot.forEach(doc => {
    data.posts.push({ id: doc.id, ...doc.data() });
  });

  // Export Post Votes
  for (const postDoc of postsSnapshot.docs) {
    const votesSnapshot = await db
      .collection(`posts/${postDoc.id}/votes`)
      .get();
    
    votesSnapshot.forEach(voteDoc => {
      data.postVotes.push({
        postId: postDoc.id,
        userId: voteDoc.id,
        ...voteDoc.data()
      });
    });
  }

  // Export Comments
  const commentsSnapshot = await db.collection('comments').get();
  commentsSnapshot.forEach(doc => {
    data.comments.push({ id: doc.id, ...doc.data() });
  });

  // Export Comment Votes (if you have them)
  for (const commentDoc of commentsSnapshot.docs) {
    const votesSnapshot = await db
      .collection(`comments/${commentDoc.id}/votes`)
      .get();
    
    votesSnapshot.forEach(voteDoc => {
      data.commentVotes.push({
        commentId: commentDoc.id,
        userId: voteDoc.id,
        ...voteDoc.data()
      });
    });
  }

  fs.writeFileSync('firebase-export.json', JSON.stringify(data, null, 2));
  console.log('✅ Data exported to firebase-export.json');
}

exportData();
```

---

### Phase 3: Import Data to PostgreSQL

Create an import script:

```typescript
// scripts/import-to-postgres.ts
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function importData() {
  const rawData = fs.readFileSync('firebase-export.json', 'utf-8');
  const data = JSON.parse(rawData);

  console.log('🚀 Starting data import...');

  // Import Users
  console.log('Importing users...');
  for (const user of data.users) {
    await prisma.user.upsert({
      where: { id: user.uid || user.id },
      update: {},
      create: {
        id: user.uid || user.id,
        email: user.email,
        displayName: user.displayName || user.email?.split('@')[0],
        photoURL: user.photoURL,
        provider: user.providerData?.[0]?.providerId || 'local',
        providerId: user.providerData?.[0]?.uid,
        // Note: Cannot migrate passwords from Firebase
        // Users will need to reset password or use OAuth
        password: null
      }
    });
  }
  console.log(`✅ Imported ${data.users.length} users`);

  // Import Communities
  console.log('Importing communities...');
  for (const community of data.communities) {
    await prisma.community.upsert({
      where: { id: community.id },
      update: {},
      create: {
        id: community.id,
        name: community.id, // Use ID as name or map from your data
        creatorId: community.creatorId,
        numberOfMembers: community.numberOfMembers || 0,
        privacyType: community.privacyType || 'public',
        imageURL: community.imageURL,
        createdAt: community.createdAt?.toDate() || new Date()
      }
    });
  }
  console.log(`✅ Imported ${data.communities.length} communities`);

  // Import Community Snippets
  console.log('Importing community memberships...');
  for (const snippet of data.communitySnippets) {
    await prisma.communitySnippet.create({
      data: {
        userId: snippet.userId,
        communityId: snippet.communityId,
        isModerator: snippet.isModerator || false,
        imageURL: snippet.imageURL
      }
    });
  }
  console.log(`✅ Imported ${data.communitySnippets.length} memberships`);

  // Import Posts
  console.log('Importing posts...');
  for (const post of data.posts) {
    await prisma.post.create({
      data: {
        id: post.id,
        title: post.title,
        body: post.body || '',
        communityId: post.communityId,
        creatorId: post.creatorId,
        userDisplayText: post.userDisplayText || post.creatorDisplayName || 'Unknown',
        numberOfComments: post.numberOfComments || 0,
        voteStatus: post.voteStatus || 0,
        imageURL: post.imageURL,
        communityImageURL: post.communityImageURL,
        createdAt: post.createdAt?.toDate() || new Date()
      }
    });
  }
  console.log(`✅ Imported ${data.posts.length} posts`);

  // Import Post Votes
  console.log('Importing post votes...');
  for (const vote of data.postVotes) {
    await prisma.postVote.create({
      data: {
        postId: vote.postId,
        userId: vote.userId,
        communityId: vote.communityId,
        voteValue: vote.voteValue
      }
    });
  }
  console.log(`✅ Imported ${data.postVotes.length} post votes`);

  // Import Comments
  console.log('Importing comments...');
  for (const comment of data.comments) {
    await prisma.comment.create({
      data: {
        id: comment.id,
        postId: comment.postId,
        creatorId: comment.creatorId,
        communityId: comment.communityId,
        text: comment.text,
        voteStatus: comment.voteStatus || 0,
        creatorUsername: comment.creatorDisplayText || comment.creatorUsername || 'Unknown',
        createdAt: comment.createdAt?.toDate() || new Date()
      }
    });
  }
  console.log(`✅ Imported ${data.comments.length} comments`);

  // Import Comment Votes
  console.log('Importing comment votes...');
  for (const vote of data.commentVotes) {
    await prisma.commentVote.create({
      data: {
        commentId: vote.commentId,
        userId: vote.userId,
        voteValue: vote.voteValue
      }
    });
  }
  console.log(`✅ Imported ${data.commentVotes.length} comment votes`);

  console.log('🎉 Data import completed!');
}

importData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

---

### Phase 4: Update Frontend Code

#### 1. **Replace Firebase SDK**

Remove Firebase dependencies:
```bash
npm uninstall firebase firebase-admin firebase-functions react-firebase-hooks
```

Install API client:
```bash
npm install axios
```

#### 2. **Create API Client**

```typescript
// lib/api.ts
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

#### 3. **Update Authentication**

Replace Firebase auth with JWT:

```typescript
// hooks/useAuth.ts (Before - Firebase)
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/firebase/clientApp';

export const useAuth = () => {
  const [user, loading] = useAuthState(auth);
  return { user, loading };
};
```

```typescript
// hooks/useAuth.ts (After - JWT)
import { useState, useEffect } from 'react';
import api from '@/lib/api';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user);
      } catch (error) {
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  return { user, loading };
};
```

#### 4. **Update Data Fetching**

Replace Firestore queries with API calls:

```typescript
// Before (Firebase)
import { collection, getDocs } from 'firebase/firestore';
import { firestore } from '@/firebase/clientApp';

const fetchPosts = async () => {
  const postsRef = collection(firestore, 'posts');
  const snapshot = await getDocs(postsRef);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};
```

```typescript
// After (Express API)
import api from '@/lib/api';

const fetchPosts = async (page = 1, limit = 10) => {
  const { data } = await api.get(`/posts?page=${page}&limit=${limit}`);
  return data.posts;
};
```

---

### Phase 5: Handle Authentication Migration

Since you can't export Firebase passwords, users need to:

**Option 1: Password Reset Flow**
1. User tries to login
2. If user exists but has no password, show "Reset Password" option
3. Send password reset email
4. User creates new password

**Option 2: OAuth Migration**
1. Encourage users to login with Google OAuth
2. Match by email address
3. Link OAuth account to existing user

**Option 3: Force Password Reset**
1. Send email to all users announcing the migration
2. Include password reset link
3. Users set new passwords before migration

---

### Phase 6: File Storage Migration

If using Firebase Storage, migrate to:

**Option 1: Local Storage (Development)**
- Already configured with Multer
- Files stored in `/uploads` directory

**Option 2: AWS S3 (Production)**
```bash
npm install @aws-sdk/client-s3 multer-s3
```

Update multer config:
```typescript
import { S3Client } from '@aws-sdk/client-s3';
import multerS3 from 'multer-s3';

const s3 = new S3Client({ region: 'us-east-1' });

const storage = multerS3({
  s3,
  bucket: 'your-bucket-name',
  key: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
```

---

## 🧪 Testing Checklist

- [ ] All users can login
- [ ] Communities display correctly
- [ ] Posts can be created and voted on
- [ ] Comments can be created and voted on
- [ ] Images upload successfully
- [ ] User profiles work
- [ ] Search functionality works
- [ ] Pagination works correctly

---

## 🚀 Deployment

After migration, update:

1. **Environment Variables**
   - Set `DATABASE_URL` for production PostgreSQL
   - Update `FRONTEND_URL`
   - Set `NODE_ENV=production`

2. **Run Migrations**
   ```bash
   npm run prisma:migrate deploy
   ```

3. **Start Server**
   ```bash
   npm run build
   npm start
   ```

---

## 📝 Notes

- Firebase Timestamps need conversion: `timestamp.toDate()`
- User passwords cannot be migrated (hashed differently)
- Firebase Storage URLs may need updating
- Test thoroughly before switching production traffic
- Keep Firebase running in parallel during migration for rollback

---

## 🆘 Troubleshooting

**Issue: Users can't login**
- Check if user exists in database
- Verify JWT_SECRET is set
- Check token expiration

**Issue: Data missing after migration**
- Verify export script captured all data
- Check for errors in import script logs
- Compare record counts between Firebase and PostgreSQL

**Issue: Images not loading**
- Update image URLs in database
- Check file upload configuration
- Verify storage permissions
