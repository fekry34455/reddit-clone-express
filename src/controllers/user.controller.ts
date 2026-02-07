import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

// Validation schemas
const updateProfileSchema = z.object({
  displayName: z.string().min(1, 'Display name is required').optional(),
  photoURL: z.string().url('Invalid photo URL').optional()
});

// Get User Profile
export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        photoURL: true,
        provider: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            comments: true,
            communities: true,
            snippets: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error fetching user profile' });
  }
};

// Update User Profile
export const updateUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const updates = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: userId },
      data: updates,
      select: {
        id: true,
        email: true,
        displayName: true,
        photoURL: true,
        provider: true,
        createdAt: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Update user profile error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
};
