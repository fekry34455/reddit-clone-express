# Frontend Integration Examples

Examples of how to integrate the Express backend with your Next.js frontend.

---

## 📦 Setup

### 1. Install Dependencies

```bash
npm install axios
```

### 2. Create API Client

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

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 🔐 Authentication Examples

### Login Component

```typescript
// components/Auth/Login.tsx
import { useState } from 'react';
import api from '@/lib/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/auth/login', { email, password });
      
      // Save token
      localStorage.setItem('token', data.token);
      
      // Redirect or update state
      window.location.href = '/';
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      {error && <div className="error">{error}</div>}
      
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

### Register Component

```typescript
// components/Auth/Register.tsx
import { useState } from 'react';
import api from '@/lib/api';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    displayName: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await api.post('/auth/register', formData);
      
      localStorage.setItem('token', data.token);
      window.location.href = '/';
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleRegister}>
      {error && <div className="error">{error}</div>}
      
      <input
        type="text"
        value={formData.displayName}
        onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
        placeholder="Display Name"
      />
      
      <input
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        placeholder="Email"
        required
      />
      
      <input
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        placeholder="Password"
        required
      />
      
      <button type="submit" disabled={loading}>
        {loading ? 'Registering...' : 'Register'}
      </button>
    </form>
  );
}
```

### useAuth Hook

```typescript
// hooks/useAuth.ts
import { useState, useEffect } from 'react';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL: string | null;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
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

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    window.location.href = '/login';
  };

  return { user, loading, logout };
}
```

---

## 🏘️ Community Examples

### Create Community

```typescript
// components/Community/CreateCommunity.tsx
import { useState } from 'react';
import api from '@/lib/api';

export default function CreateCommunity() {
  const [name, setName] = useState('');
  const [privacyType, setPrivacyType] = useState('public');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await api.post('/communities', {
        name,
        privacyType
      });
      
      // Redirect to new community
      window.location.href = `/r/${data.community.name}`;
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create community');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleCreate}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Community name"
        required
      />
      
      <select value={privacyType} onChange={(e) => setPrivacyType(e.target.value)}>
        <option value="public">Public</option>
        <option value="restricted">Restricted</option>
        <option value="private">Private</option>
      </select>
      
      <button type="submit" disabled={loading}>
        Create Community
      </button>
    </form>
  );
}
```

### Community List

```typescript
// components/Community/CommunityList.tsx
import { useState, useEffect } from 'react';
import api from '@/lib/api';

export default function CommunityList() {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const { data } = await api.get('/communities?limit=20');
        setCommunities(data.communities);
      } catch (err) {
        console.error('Failed to fetch communities', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCommunities();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {communities.map((community: any) => (
        <div key={community.id}>
          <h3>{community.name}</h3>
          <p>{community.numberOfMembers} members</p>
          <a href={`/r/${community.name}`}>Visit</a>
        </div>
      ))}
    </div>
  );
}
```

### Join/Leave Community

```typescript
// hooks/useCommunity.ts
import { useState } from 'react';
import api from '@/lib/api';

export function useCommunity(communityId: string) {
  const [loading, setLoading] = useState(false);

  const joinCommunity = async () => {
    setLoading(true);
    try {
      await api.post(`/communities/${communityId}/join`);
      // Refresh or update state
      window.location.reload();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to join');
    } finally {
      setLoading(false);
    }
  };

  const leaveCommunity = async () => {
    setLoading(true);
    try {
      await api.post(`/communities/${communityId}/leave`);
      window.location.reload();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to leave');
    } finally {
      setLoading(false);
    }
  };

  return { joinCommunity, leaveCommunity, loading };
}
```

---

## 📝 Post Examples

### Create Post

```typescript
// components/Post/CreatePost.tsx
import { useState } from 'react';
import api from '@/lib/api';

export default function CreatePost({ communityId }: { communityId: string }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('body', body);
      formData.append('communityId', communityId);
      
      if (image) {
        formData.append('image', image);
      }

      const { data } = await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Redirect to post
      window.location.href = `/r/${communityId}/comments/${data.post.id}`;
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        required
      />
      
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Text (optional)"
      />
      
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setImage(e.target.files?.[0] || null)}
      />
      
      <button type="submit" disabled={loading}>
        Post
      </button>
    </form>
  );
}
```

### Post Feed

```typescript
// components/Post/PostFeed.tsx
import { useState, useEffect } from 'react';
import api from '@/lib/api';

export default function PostFeed({ communityId }: { communityId?: string }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const url = communityId
          ? `/posts/community/${communityId}?page=${page}`
          : `/posts?page=${page}`;
        
        const { data } = await api.get(url);
        setPosts(data.posts);
      } catch (err) {
        console.error('Failed to fetch posts', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [communityId, page]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {posts.map((post: any) => (
        <div key={post.id}>
          <h3>{post.title}</h3>
          <p>{post.body}</p>
          <p>👍 {post.voteStatus} votes | 💬 {post.numberOfComments} comments</p>
          <a href={`/r/${post.community.name}/comments/${post.id}`}>View</a>
        </div>
      ))}
      
      <button onClick={() => setPage(page - 1)} disabled={page === 1}>
        Previous
      </button>
      <button onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  );
}
```

### Vote on Post

```typescript
// components/Post/VoteButtons.tsx
import { useState } from 'react';
import api from '@/lib/api';

interface VoteButtonsProps {
  postId: string;
  initialVoteStatus: number;
  currentUserVote?: number;
}

export default function VoteButtons({ 
  postId, 
  initialVoteStatus,
  currentUserVote 
}: VoteButtonsProps) {
  const [voteStatus, setVoteStatus] = useState(initialVoteStatus);
  const [userVote, setUserVote] = useState(currentUserVote || 0);

  const handleVote = async (value: number) => {
    try {
      const { data } = await api.post(`/posts/${postId}/vote`, {
        voteValue: userVote === value ? 0 : value
      });
      
      setVoteStatus(data.voteStatus);
      setUserVote(userVote === value ? 0 : value);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to vote');
    }
  };

  return (
    <div>
      <button 
        onClick={() => handleVote(1)}
        className={userVote === 1 ? 'active' : ''}
      >
        ▲
      </button>
      
      <span>{voteStatus}</span>
      
      <button 
        onClick={() => handleVote(-1)}
        className={userVote === -1 ? 'active' : ''}
      >
        ▼
      </button>
    </div>
  );
}
```

---

## 💬 Comment Examples

### Create Comment

```typescript
// components/Comment/CreateComment.tsx
import { useState } from 'react';
import api from '@/lib/api';

export default function CreateComment({ postId, onCommentAdded }: any) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await api.post('/comments', {
        postId,
        text
      });
      
      setText('');
      onCommentAdded(data.comment);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to comment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What are your thoughts?"
        required
      />
      <button type="submit" disabled={loading}>
        Comment
      </button>
    </form>
  );
}
```

### Comment List

```typescript
// components/Comment/CommentList.tsx
import { useState, useEffect } from 'react';
import api from '@/lib/api';

export default function CommentList({ postId }: { postId: string }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const { data } = await api.get(`/comments/post/${postId}`);
        setComments(data.comments);
      } catch (err) {
        console.error('Failed to fetch comments', err);
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [postId]);

  if (loading) return <div>Loading comments...</div>;

  return (
    <div>
      {comments.map((comment: any) => (
        <div key={comment.id}>
          <p><strong>{comment.creator.displayName}</strong></p>
          <p>{comment.text}</p>
          <p>👍 {comment.voteStatus}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 🔧 Environment Setup

Create `.env.local` in Next.js project:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

For production:
```env
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api
```

---

## 🚀 Usage

```typescript
// pages/index.tsx
import { useAuth } from '@/hooks/useAuth';
import PostFeed from '@/components/Post/PostFeed';

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>Welcome {user?.displayName || 'Guest'}</h1>
      <PostFeed />
    </div>
  );
}
```

---

These examples should help you integrate the Express backend with your Next.js frontend. Adjust styling and logic as needed for your specific use case!
