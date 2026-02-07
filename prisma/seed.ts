import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create test users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const user1 = await prisma.user.upsert({
    where: { email: 'john@example.com' },
    update: {},
    create: {
      email: 'john@example.com',
      password: hashedPassword,
      displayName: 'John Doe',
      provider: 'local'
    }
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'jane@example.com' },
    update: {},
    create: {
      email: 'jane@example.com',
      password: hashedPassword,
      displayName: 'Jane Smith',
      provider: 'local'
    }
  });

  const user3 = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      password: hashedPassword,
      displayName: 'Bob Johnson',
      provider: 'local'
    }
  });

  console.log('✅ Created test users');

  // Create communities
  const programming = await prisma.community.upsert({
    where: { name: 'programming' },
    update: {},
    create: {
      name: 'programming',
      creatorId: user1.id,
      privacyType: 'public',
      numberOfMembers: 3
    }
  });

  const javascript = await prisma.community.upsert({
    where: { name: 'javascript' },
    update: {},
    create: {
      name: 'javascript',
      creatorId: user2.id,
      privacyType: 'public',
      numberOfMembers: 2
    }
  });

  const webdev = await prisma.community.upsert({
    where: { name: 'webdev' },
    update: {},
    create: {
      name: 'webdev',
      creatorId: user1.id,
      privacyType: 'public',
      numberOfMembers: 2
    }
  });

  console.log('✅ Created communities');

  // Create community snippets (memberships)
  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user1.id,
        communityId: programming.id
      }
    },
    update: {},
    create: {
      userId: user1.id,
      communityId: programming.id,
      isModerator: true
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user2.id,
        communityId: programming.id
      }
    },
    update: {},
    create: {
      userId: user2.id,
      communityId: programming.id,
      isModerator: false
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user3.id,
        communityId: programming.id
      }
    },
    update: {},
    create: {
      userId: user3.id,
      communityId: programming.id,
      isModerator: false
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user2.id,
        communityId: javascript.id
      }
    },
    update: {},
    create: {
      userId: user2.id,
      communityId: javascript.id,
      isModerator: true
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user1.id,
        communityId: javascript.id
      }
    },
    update: {},
    create: {
      userId: user1.id,
      communityId: javascript.id,
      isModerator: false
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user1.id,
        communityId: webdev.id
      }
    },
    update: {},
    create: {
      userId: user1.id,
      communityId: webdev.id,
      isModerator: true
    }
  });

  await prisma.communitySnippet.upsert({
    where: {
      userId_communityId: {
        userId: user3.id,
        communityId: webdev.id
      }
    },
    update: {},
    create: {
      userId: user3.id,
      communityId: webdev.id,
      isModerator: false
    }
  });

  console.log('✅ Created community memberships');

  // Create posts
  const post1 = await prisma.post.create({
    data: {
      title: 'What is your favorite programming language?',
      body: 'I am curious to know what programming languages everyone prefers and why. Share your thoughts!',
      communityId: programming.id,
      creatorId: user1.id,
      userDisplayText: user1.displayName!,
      voteStatus: 5,
      numberOfComments: 2
    }
  });

  const post2 = await prisma.post.create({
    data: {
      title: 'Best practices for async/await in JavaScript',
      body: 'Here are some tips for using async/await effectively in your JavaScript code...',
      communityId: javascript.id,
      creatorId: user2.id,
      userDisplayText: user2.displayName!,
      voteStatus: 12,
      numberOfComments: 1
    }
  });

  const post3 = await prisma.post.create({
    data: {
      title: 'How to center a div in CSS',
      body: 'The age-old question! Here are multiple methods to center a div...',
      communityId: webdev.id,
      creatorId: user1.id,
      userDisplayText: user1.displayName!,
      voteStatus: 8,
      numberOfComments: 3
    }
  });

  console.log('✅ Created posts');

  // Create post votes
  await prisma.postVote.create({
    data: {
      postId: post1.id,
      userId: user2.id,
      communityId: programming.id,
      voteValue: 1
    }
  });

  await prisma.postVote.create({
    data: {
      postId: post2.id,
      userId: user1.id,
      communityId: javascript.id,
      voteValue: 1
    }
  });

  console.log('✅ Created post votes');

  // Create comments
  await prisma.comment.create({
    data: {
      postId: post1.id,
      creatorId: user2.id,
      communityId: programming.id,
      text: 'I love TypeScript! It makes large codebases much more maintainable.',
      creatorUsername: user2.displayName!,
      voteStatus: 3
    }
  });

  await prisma.comment.create({
    data: {
      postId: post1.id,
      creatorId: user3.id,
      communityId: programming.id,
      text: 'Python is my go-to for data science and automation tasks.',
      creatorUsername: user3.displayName!,
      voteStatus: 2
    }
  });

  await prisma.comment.create({
    data: {
      postId: post2.id,
      creatorId: user1.id,
      communityId: javascript.id,
      text: 'Great tips! I would also add error handling with try-catch blocks.',
      creatorUsername: user1.displayName!,
      voteStatus: 5
    }
  });

  await prisma.comment.create({
    data: {
      postId: post3.id,
      creatorId: user2.id,
      communityId: webdev.id,
      text: 'Flexbox is the modern way to go!',
      creatorUsername: user2.displayName!,
      voteStatus: 4
    }
  });

  await prisma.comment.create({
    data: {
      postId: post3.id,
      creatorId: user3.id,
      communityId: webdev.id,
      text: 'Grid is even better for complex layouts.',
      creatorUsername: user3.displayName!,
      voteStatus: 3
    }
  });

  await prisma.comment.create({
    data: {
      postId: post3.id,
      creatorId: user1.id,
      communityId: webdev.id,
      text: 'Both are great! Use the right tool for the job.',
      creatorUsername: user1.displayName!,
      voteStatus: 6
    }
  });

  console.log('✅ Created comments');

  console.log('🎉 Database seed completed!');
  console.log('\n📝 Test Credentials:');
  console.log('Email: john@example.com | Password: password123');
  console.log('Email: jane@example.com | Password: password123');
  console.log('Email: bob@example.com | Password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
