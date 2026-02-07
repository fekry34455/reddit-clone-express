import { Router } from 'express';
import { 
  register, 
  login, 
  logout, 
  getCurrentUser,
  googleAuth,
  googleAuthCallback
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Local authentication
router.post('/register', register);
router.post('/login', login);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getCurrentUser);

// Google OAuth
router.get('/google', googleAuth);
router.get('/google/callback', googleAuthCallback);

export default router;
