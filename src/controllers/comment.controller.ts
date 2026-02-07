import { Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

// Validation schemas
const createCommentSchema = z.object({
  postId: z.string().uuid('Invalid post ID'),
  text: z.string().min(1, 'Comment text is required')
});

const updateCommentSchema = z.object({
  text: z.string().min(1, 'Comment text is required')
});

const voteSchema = z.object({
  voteValue: z.number().int().min(-1).max(1)
});

// Create Comment
export const createComment = async (req: AuthRequest, res: Response) => {
  try {
    const { postId, text } = createCommentSchema.parse(req.body);
    const userId = req.user!.id;

    // Get post and user info
    const [post, user] = await Promise.all([
      prisma.post.findUnique({
        where: { id: postId }
      }),
      prisma.user.findUnique({
        where: { id: userId }
      })
    ]);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Create comment and update post comment count
    const [comment] = await prisma.$transaction([
      prisma.comment.create({
        data: {
          postId,
          creatorId: userId,
          communityId: post.communityId,
          text,
          creatorUsername: user?.displayName || user?.email || 'Anonymous'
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
              votes: true
            }
          }
        }
      }),
      prisma.post.update({
        where: { id: postId },
        data: {
          numberOfComments: {
            increment: 1
          }
        }
      })
    ]);

    res.status(201).json({
      success: true,
      message: 'Comment created successfully',
      comment
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Create comment error:', error);
    res.status(500).json({ message: 'Server error creating comment' });
  }
};

// Get Post Comments
export const getPostComments = async (req: AuthRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const userId = req.user?.id;

    const comments = await prisma.comment.findMany({
      where: { postId },
      orderBy: {
        createdAt: 'asc'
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
            votes: true
          }
        }
      }
    });

    // Get user votes if authenticated
    let commentsWithVotes = comments;
    if (userId) {
      const commentIds = comments.map(c => c.id);
      const userVotes = await prisma.commentVote.findMany({
        where: {
          commentId: { in: commentIds },
          userId
        }
      });

      const votesMap = new Map(userVotes.map(v => [v.commentId, v]));
      
      commentsWithVotes = comments.map(comment => ({
        ...comment,
        currentUserVote: votesMap.has(comment.id)
          ? {
              id: votesMap.get(comment.id)!.id,
              voteValue: votesMap.get(comment.id)!.voteValue
            }
          : null
      }));
    }

    res.json({
      success: true,
      comments: commentsWithVotes
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Server error fetching comments' });
  }
};

// Update Comment
export const updateComment = async (req: AuthRequest, res: Response) => {
  try {
    const { commentId } = req.params;
    const { text } = updateCommentSchema.parse(req.body);
    const userId = req.user!.id;

    // Check if comment exists and user is creator
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.creatorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to update this comment' });
    }

    // Update comment
    const updatedComment = await prisma.comment.update({
      where: { id: commentId },
      data: { text },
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
            votes: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Comment updated successfully',
      comment: updatedComment
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Update comment error:', error);
    res.status(500).json({ message: 'Server error updating comment' });
  }
};

// Delete Comment
export const deleteComment = async (req: AuthRequest, res: Response) => {
  try {
    const { commentId } = req.params;
    const userId = req.user!.id;

    // Check if comment exists and user is creator
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.creatorId !== userId) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // Delete comment and update post comment count
    await prisma.$transaction([
      prisma.comment.delete({
        where: { id: commentId }
      }),
      prisma.post.update({
        where: { id: comment.postId },
        data: {
          numberOfComments: {
            decrement: 1
          }
        }
      })
    ]);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Server error deleting comment' });
  }
};

// Vote on Comment
export const voteComment = async (req: AuthRequest, res: Response) => {
  try {
    const { commentId } = req.params;
    const { voteValue } = voteSchema.parse(req.body);
    const userId = req.user!.id;

    // Get comment
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check existing vote
    const existingVote = await prisma.commentVote.findUnique({
      where: {
        commentId_userId: {
          commentId,
          userId
        }
      }
    });

    if (voteValue === 0) {
      // Remove vote
      if (existingVote) {
        await prisma.$transaction([
          prisma.commentVote.delete({
            where: {
              commentId_userId: {
                commentId,
                userId
              }
            }
          }),
          prisma.comment.update({
            where: { id: commentId },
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
        voteStatus: comment.voteStatus + (existingVote ? -existingVote.voteValue : 0)
      });
    }

    if (existingVote) {
      // Update existing vote
      if (existingVote.voteValue === voteValue) {
        return res.json({
          success: true,
          message: 'Already voted',
          voteStatus: comment.voteStatus
        });
      }

      const voteDiff = voteValue - existingVote.voteValue;

      await prisma.$transaction([
        prisma.commentVote.update({
          where: {
            commentId_userId: {
              commentId,
              userId
            }
          },
          data: { voteValue }
        }),
        prisma.comment.update({
          where: { id: commentId },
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
        voteStatus: comment.voteStatus + voteDiff
      });
    }

    // Create new vote
    await prisma.$transaction([
      prisma.commentVote.create({
        data: {
          commentId,
          userId,
          voteValue
        }
      }),
      prisma.comment.update({
        where: { id: commentId },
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
      voteStatus: comment.voteStatus + voteValue
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors
      });
    }

    console.error('Vote comment error:', error);
    res.status(500).json({ message: 'Server error voting on comment' });
  }
};
