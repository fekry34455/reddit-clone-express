import { Router } from 'express';
import {
  createCommunity,
  getCommunity,
  getCommunities,
  joinCommunity,
  leaveCommunity,
  updateCommunity,
  getUserCommunities
} from '../controllers/community.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/', authenticate, createCommunity);
router.get('/', getCommunities);
router.get('/my', authenticate, getUserCommunities);
router.get('/:communityId', optionalAuth, getCommunity);
router.put('/:communityId', authenticate, updateCommunity);
router.post('/:communityId/join', authenticate, joinCommunity);
router.post('/:communityId/leave', authenticate, leaveCommunity);

export default router;
