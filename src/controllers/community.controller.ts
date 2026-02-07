import { Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

// Validation schemas
const createCommunitySchema = z.object({
  name: z.string().min(3, 'Community name must be at least 3 characters'),
  privacyType: z.enum(['public', 'restricted', 'private']).default('public'),
  imageURL: z.string().url().optional()
});

const updateCommunitySchema = z.object({
  imageURL: z.string().url().optional(),
  privacyType: z.enum(['public', 'restricted', 'private']).optional()
});

// Create Community
export const createCommunity = async (req: AuthRequest, res: Response) => {
  try {
    const { name, privacyType, imageURL } = createCommunitySchema.parse(req.body);
    const userId = req.user!.id;

    // Check if community name already exists
    const existingCommunity = await prisma.community.findUnique({
      where: { name: name.toLowerCase() }
    });

    if (existingCommunity) {
      return res.status(400).json({ message: 'Community name already exists' });
    }

    // Create community
    const community = await prisma.community.create({
      data: {
        name: name.toLowerCase(),
        creatorId: userId,
        privacyType,
        imageURL,
        numberOfMembers: 1
      }
    });

    // Automatically join the creator to the community
    await prisma.communitySnippet.create({
      data: {
        userId,
        communityId: community.id,
        isModerator: true,
        imageURL
      }
    });

    res.status(201).json({
      success: true,
      message: 'Community created successfully',
      community
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create community error:', error);
    res.status(500).json({ message: 'Server error creating community' });
  }
};

// Get Community
export const getCommunity = async (req: AuthRequest, res: Response) => {
  try {
    const { communityId } = req.params;
    const userId = req.user?.id;

    const community = await prisma.community.findUnique({
      where: { id: communityId },
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            photoURL: true
          }
        },
        _count: {
          select: {
            posts: true,
            snippets: true
          }
        }
      }
    });

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is a member
    let isJoined = false;
    let isModerator = false;

    if (userId) {
      const snippet = await prisma.communitySnippet.findUnique({
        where: {
          userId_communityId: {
            userId,
            communityId
          }
        }
      });

      if (snippet) {
        isJoined = true;
        isModerator = snippet.isModerator;
      }
    }

    res.json({
      success: true,
      community: {
        ...community,
        isJoined,
        isModerator
      }
    });
  } catch (error) {
    console.error('Get community error:', error);
    res.status(500).json({ message: 'Server error fetching community' });
  }
};

// Get Communities (with pagination and search)
export const getCommunities = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const search = req.query.search as string;
    const skip = (page - 1) * limit;

    const where = search
      ? {
          name: {
            contains: search.toLowerCase(),
            mode: 'insensitive' as const
          }
        }
      : {};

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          numberOfMembers: 'desc'
        },
        include: {
          creator: {
            select: {
              id: true,
              displayName: true,
              photoURL: true
            }
          },
          _count: {
            select: {
              posts: true
            }
          }
        }
      }),
      prisma.community.count({ where })
    ]);

    res.json({
      success: true,
      communities,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get communities error:', error);
    res.status(500).json({ message: 'Server error fetching communities' });
  }
};

// Get User Communities
export const getUserCommunities = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const snippets = await prisma.communitySnippet.findMany({
      where: { userId },
      include: {
        community: {
          include: {
            _count: {
              select: {
                posts: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      communities: snippets.map(snippet => ({
        ...snippet.community,
        isModerator: snippet.isModerator
      }))
    });
  } catch (error) {
    console.error('Get user communities error:', error);
    res.status(500).json({ message: 'Server error fetching user communities' });
  }
};

// Join Community
export const joinCommunity = async (req: AuthRequest, res: Response) => {
  try {
    const { communityId } = req.params;
    const userId = req.user!.id;

    // Check if community exists
    const community = await prisma.community.findUnique({
      where: { id: communityId }
    });

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if already joined
    const existingSnippet = await prisma.communitySnippet.findUnique({
      where: {
        userId_communityId: {
          userId,
          communityId
        }
      }
    });

    if (existingSnippet) {
      return res.status(400).json({ message: 'Already a member of this community' });
    }

    // Join community
    await prisma.$transaction([
      prisma.communitySnippet.create({
        data: {
          userId,
          communityId,
          imageURL: community.imageURL
        }
      }),
      prisma.community.update({
        where: { id: communityId },
        data: {
          numberOfMembers: {
            increment: 1
          }
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Successfully joined community'
    });
  } catch (error) {
    console.error('Join community error:', error);
    res.status(500).json({ message: 'Server error joining community' });
  }
};

// Leave Community
export const leaveCommunity = async (req: AuthRequest, res: Response) => {
  try {
    const { communityId } = req.params;
    const userId = req.user!.id;

    // Check if member
    const snippet = await prisma.communitySnippet.findUnique({
      where: {
        userId_communityId: {
          userId,
          communityId
        }
      }
    });

    if (!snippet) {
      return res.status(400).json({ message: 'Not a member of this community' });
    }

    // Check if creator
    const community = await prisma.community.findUnique({
      where: { id: communityId }
    });

    if (community?.creatorId === userId) {
      return res.status(400).json({ 
        message: 'Community creator cannot leave. Delete the community instead.' 
      });
    }

    // Leave community
    await prisma.$transaction([
      prisma.communitySnippet.delete({
        where: {
          userId_communityId: {
            userId,
            communityId
          }
        }
      }),
      prisma.community.update({
        where: { id: communityId },
        data: {
          numberOfMembers: {
            decrement: 1
          }
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Successfully left community'
    });
  } catch (error) {
    console.error('Leave community error:', error);
    res.status(500).json({ message: 'Server error leaving community' });
  }
};

// Update Community
export const updateCommunity = async (req: AuthRequest, res: Response) => {
  try {
    const { communityId } = req.params;
    const userId = req.user!.id;
    const updates = updateCommunitySchema.parse(req.body);

    // Check if user is moderator
    const snippet = await prisma.communitySnippet.findUnique({
      where: {
        userId_communityId: {
          userId,
          communityId
        }
      }
    });

    if (!snippet?.isModerator) {
      return res.status(403).json({ message: 'Only moderators can update community' });
    }

    // Update community
    const community = await prisma.community.update({
      where: { id: communityId },
      data: updates
    });

    res.json({
      success: true,
      message: 'Community updated successfully',
      community
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Update community error:', error);
    res.status(500).json({ message: 'Server error updating community' });
  }
};
