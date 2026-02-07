import { Router } from 'express';
import {
  createComment,
  getPostComments,
  updateComment,
  deleteComment,
  voteComment
} from '../controllers/comment.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/', authenticate, createComment);
router.get('/post/:postId', optionalAuth, getPostComments);
router.put('/:commentId', authenticate, updateComment);
router.delete('/:commentId', authenticate, deleteComment);
router.post('/:commentId/vote', authenticate, voteComment);

export default router;
