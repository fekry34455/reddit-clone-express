import { Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

// Validation schemas
const createPostSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  body: z.string(),
  communityId: z.string().uuid('Invalid community ID')
});

const updatePostSchema = z.object({
  title: z.string().min(1, 'Title is required').optional(),
  body: z.string().optional()
});

const voteSchema = z.object({
  voteValue: z.number().int().min(-1).max(1)
});

// Create Post
export const createPost = async (req: AuthRequest, res: Response) => {
  try {
    const { title, body, communityId } = createPostSchema.parse(req.body);
    const userId = req.user!.id;
    const imageFile = req.file;

    // Check if user is member of community
    const snippet = await prisma.communitySnippet.findUnique({
      where: {
        userId_communityId: {
          userId,
          communityId
        }
      }
    });

    if (!snippet) {
      return res.status(403).json({ 
        message: 'Must be a member of the community to post' 
      });
    }

    // Get community and user info
    const [community, user] = await Promise.all([
      prisma.community.findUnique({
        where: { id: communityId }
      }),
      prisma.user.findUnique({
        where: { id: userId }
      })
    ]);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Create post
    const imageURL = imageFile 
      ? `${req.protocol}://${req.get('host')}/uploads/${imageFile.filename}`
      : undefined;

    const post = await prisma.post.create({
      data: {
        title,
        body,
        communityId,
        creatorId: userId,
        userDisplayText: user?.displayName || user?.email || 'Anonymous',
        communityImageURL: community.imageURL,
        imageURL
      },
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            photoURL: true
          }
        },
        community: {
          select: {
            id: true,
            name: true,
            imageURL: true
          }
        },
        _count: {
          select: {
            comments: true,
            votes: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create post error:', error);
    res.status(500).json({ message: 'Server error creating post' });
  }
};

// Get Post
export const getPost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            photoURL: true
          }
        },
        community: {
          select: {
            id: true,
            name: true,
            imageURL: true
          }
        },
        _count: {
          select: {
            comments: true,
            votes: true
          }
        }
      }
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Get user's vote if authenticated
    let currentUserVote = null;
    if (userId) {
      currentUserVote = await prisma.postVote.findUnique({
        where: {
          postId_userId: {
            postId,
            userId
          }
        }
      });
    }

    res.json({
      success: true,
      post: {
        ...post,
        currentUserVoteStatus: currentUserVote
          ? {
              id: currentUserVote.id,
              voteValue: currentUserVote.voteValue
            }
          : null
      }
    });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Server error fetching post' });
  }
};

// Get Posts (Feed)
export const getPosts = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const userId = req.user?.id;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          creator: {
            select: {
              id: true,
              displayName: true,
              photoURL: true
            }
          },
          community: {
            select: {
              id: true,
              name: true,
              imageURL: true
            }
          },
          _count: {
            select: {
              comments: true,
              votes: true
            }
          }
        }
      }),
      prisma.post.count()
    ]);

    // Get user votes if authenticated
    let postsWithVotes = posts;
    if (userId) {
      const postIds = posts.map(p => p.id);
      const userVotes = await prisma.postVote.findMany({
        where: {
          postId: { in: postIds },
          userId
        }
      });

      const votesMap = new Map(userVotes.map(v => [v.postId, v]));
      
      postsWithVotes = posts.map(post => ({
        ...post,
        currentUserVoteStatus: votesMap.has(post.id)
          ? {
              id: votesMap.get(post.id)!.id,
              voteValue: votesMap.get(post.id)!.voteValue
            }
          : null
      }));
    }

    res.json({
      success: true,
      posts: postsWithVotes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: 'Server error fetching posts' });
  }
};

// Get Community Posts
export const getCommunityPosts = async (req: AuthRequest, res: Response) => {
  try {
    const { communityId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;
    const userId = req.user?.id;

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: { communityId },
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          creator: {
            select: {
              id: true,
              displayName: true,
              photoURL: true
            }
          },
          community: {
            select: {
              id: true,
              name: true,
              imageURL: true
            }
          },
          _count: {
            select: {
              comments: true,
              votes: true
            }
          }
        }
      }),
      prisma.post.count({ where: { communityId } })
    ]);

    // Get user votes if authenticated
    let postsWithVotes = posts;
    if (userId) {
      const postIds = posts.map(p => p.id);
      const userVotes = await prisma.postVote.findMany({
        where: {
          postId: { in: postIds },
          userId
        }
      });

      const votesMap = new Map(userVotes.map(v => [v.postId, v]));
      
      postsWithVotes = posts.map(post => ({
        ...post,
        currentUserVoteStatus: votesMap.has(post.id)
          ? {
              id: votesMap.get(post.id)!.id,
              voteValue: votesMap.get(post.id)!.voteValue
            }
          : null
      }));
    }

    res.json({
      success: true,
      posts: postsWithVotes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get community posts error:', error);
    res.status(500).json({ message: 'Server error fetching community posts' });
  }
};

// Update Post
export const updatePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user!.id;
    const updates = updatePostSchema.parse(req.body);

    // Check if post exists and user is creator
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.creatorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this post' });
    }

    // Update post
    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: updates,
      include: {
        creator: {
          select: {
            id: true,
            displayName: true,
            photoURL: true
          }
        },
        community: {
          select: {
            id: true,
            name: true,
            imageURL: true
          }
        },
        _count: {
          select: {
            comments: true,
            votes: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Post updated successfully',
      post: updatedPost
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Update post error:', error);
    res.status(500).json({ message: 'Server error updating post' });
  }
};

// Delete Post
export const deletePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user!.id;

    // Check if post exists and user is creator
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.creatorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    // Delete post (cascades to votes and comments)
    await prisma.post.delete({
      where: { id: postId }
    });

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: 'Server error deleting post' });
  }
};

// Vote on Post
export const votePost = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const { voteValue } = voteSchema.parse(req.body);
    const userId = req.user!.id;

    // Get post
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check existing vote
    const existingVote = await prisma.postVote.findUnique({
      where: {
        postId_userId: {
          postId,
          userId
        }
      }
    });

    if (voteValue === 0) {
      // Remove vote
      if (existingVote) {
        await prisma.$transaction([
          prisma.postVote.delete({
            where: {
              postId_userId: {
                postId,
                userId
              }
            }
          }),
          prisma.post.update({
            where: { id: postId },
            data: {
              voteStatus: {
                increment: -existingVote.voteValue
              }
            }
          })
        ]);
      }

      return res.json({
        success: true,
        message: 'Vote removed',
        voteStatus: post.voteStatus + (existingVote ? -existingVote.voteValue : 0)
      });
    }

    if (existingVote) {
      // Update existing vote
      if (existingVote.voteValue === voteValue) {
        return res.json({
          success: true,
          message: 'Already voted',
          voteStatus: post.voteStatus
        });
      }

      const voteDiff = voteValue - existingVote.voteValue;

      await prisma.$transaction([
        prisma.postVote.update({
          where: {
            postId_userId: {
              postId,
              userId
            }
          },
          data: { voteValue }
        }),
        prisma.post.update({
          where: { id: postId },
          data: {
            voteStatus: {
              increment: voteDiff
            }
          }
        })
      ]);

      return res.json({
        success: true,
        message: 'Vote updated',
        voteStatus: post.voteStatus + voteDiff
      });
    }

    // Create new vote
    await prisma.$transaction([
      prisma.postVote.create({
        data: {
          postId,
          userId,
          communityId: post.communityId,
          voteValue
        }
      }),
      prisma.post.update({
        where: { id: postId },
        data: {
          voteStatus: {
            increment: voteValue
          }
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Vote added',
      voteStatus: post.voteStatus + voteValue
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Vote post error:', error);
    res.status(500).json({ message: 'Server error voting on post' });
  }
};
