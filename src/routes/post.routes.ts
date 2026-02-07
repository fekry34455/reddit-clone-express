import { Router } from 'express';
import {
  createPost,
  getPost,
  getPosts,
  getCommunityPosts,
  updatePost,
  deletePost,
  votePost
} from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { upload } from '../config/multer.config';

const router = Router();

router.post('/', authenticate, upload.single('image'), createPost);
router.get('/', optionalAuth, getPosts);
router.get('/community/:communityId', optionalAuth, getCommunityPosts);
router.get('/:postId', optionalAuth, getPost);
router.put('/:postId', authenticate, updatePost);
router.delete('/:postId', authenticate, deletePost);
router.post('/:postId/vote', authenticate, votePost);

export default router;
