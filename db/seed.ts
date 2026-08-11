import "dotenv/config";
import { db } from "./index";
import { images, profileImg } from "../fileLinks";
import {
  users,
  posts,
  comments,
  postLikes,
  commentLikes,
  tags,
  postTags,
  media,
  readingList,
  follows,
} from "./schema";

async function main() {
  console.log("⌛ Cleaning database...");
  // Clear tables in reverse dependency order
  await db.delete(follows);
  await db.delete(readingList);
  await db.delete(media);
  await db.delete(postTags);
  await db.delete(tags);
  await db.delete(commentLikes);
  await db.delete(postLikes);
  await db.delete(comments);
  await db.delete(posts);
  await db.delete(users);
  console.log("✅ Database cleaned.");

  console.log("👤 Seeding users...");
  const seededUsers = await db.insert(users).values([
    {
      id: "user_1",
      username: "john_doe",
      email: "john@example.com",
      firstName: "John",
      lastName: "Doe",
      imageUrl: profileImg[0 % profileImg.length],
      bio: "Full stack developer interested in Next.js, Postgres, and type-safe systems.",
    },
    {
      id: "user_2",
      username: "jane_smith",
      email: "jane@example.com",
      firstName: "Jane",
      lastName: "Smith",
      imageUrl: profileImg[1 % profileImg.length],
      bio: "Technical writer, UX researcher, and CSS enthusiast. Making the web beautiful.",
    },
    {
      id: "user_3",
      username: "tech_guru",
      email: "guru@example.com",
      firstName: "Alex",
      lastName: "Johnson",
      imageUrl: profileImg[2 % profileImg.length],
      bio: "Cloud architect and system designer. I talk about scale, infrastructure, and performance.",
    },
    {
      id: "user_4",
      username: "coder_dave",
      email: "dave@example.com",
      firstName: "David",
      lastName: "Miller",
      imageUrl: profileImg[3 % profileImg.length],
      bio: "Open source contributor and JavaScript hacker. Let's build things together.",
    },
    {
      id: "user_5",
      username: "creative_cat",
      email: "cat@example.com",
      firstName: "Catherine",
      lastName: "Lee",
      imageUrl: profileImg[4 % profileImg.length],
      bio: "Digital designer, illustrator, and web builder. Merging art and code.",
    },
    {
      id: "user_6",
      username: "blog_master",
      email: "editor@example.com",
      firstName: "Sarah",
      lastName: "Connor",
      imageUrl: profileImg[5 % profileImg.length],
      bio: "Editor-in-chief of unzip tech blog. Reaching 100k readers monthly.",
    },
    {
      id: "user_7",
      username: "web_dev",
      email: "web@example.com",
      firstName: "Michael",
      lastName: "Brown",
      imageUrl: profileImg[6 % profileImg.length],
      bio: "Frontend engineer specializing in React, Next.js, Tailwind, and Framer Motion.",
    },
    {
      id: "user_8",
      username: "design_pro",
      email: "design@example.com",
      firstName: "Emily",
      lastName: "Davis",
      imageUrl: profileImg[7 % profileImg.length],
      bio: "UI/UX designer. I create user journeys that make sense.",
    },
    {
      id: "user_9",
      username: "code_ninja",
      email: "ninja@example.com",
      firstName: "Ryan",
      lastName: "Wilson",
      imageUrl: profileImg[8 % profileImg.length],
      bio: "Database administrator and backend programmer. Queries are my art form.",
    },
  ]).returning();
  console.log(`✅ Seeded ${seededUsers.length} users.`);

  console.log("🏷️ Seeding tags...");
  const seededTags = await db.insert(tags).values([
    { name: "React", slug: "react" },
    { name: "Next.js", slug: "nextjs" },
    { name: "Drizzle ORM", slug: "drizzle-orm" },
    { name: "Database", slug: "database" },
    { name: "Web Development", slug: "web-development" },
    { name: "Tailwind CSS", slug: "tailwind-css" },
    { name: "Serverless", slug: "serverless" },
    { name: "TypeScript", slug: "typescript" },
  ]).returning();
  console.log(`✅ Seeded ${seededTags.length} tags.`);

  console.log("📝 Seeding posts...");
  const dummyPostContent = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "This is a rich text blog post content rendering directly from a stored TipTap JSON node structure. Utilizing JSONB columns in Postgres keeps data representation clean and easily readable.",
          },
        ],
      },
    ],
  };

  const seededPosts = await db.insert(posts).values([
    {
      authorId: "user_1",
      title: "Mastering Next.js 16 Server Components",
      slug: "mastering-nextjs-16-server-components",
      excerpt: "An in-depth guide to rendering, caching, and layout structures in the latest Next.js release.",
      coverImage: images[0 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>An in-depth guide to rendering, caching, and layout structures in the latest Next.js release. Learn how to write faster, cleaner backend components natively.</p>",
      status: "published",
      readTimeMinutes: 5,
      viewCount: 154,
      likeCount: 12,
      commentCount: 2,
      publishedAt: new Date(),
    },
    {
      authorId: "user_2",
      title: "Clean Database Architectures with Drizzle ORM",
      slug: "clean-database-architectures-with-drizzle-orm",
      excerpt: "How to define schema relations and maintain type safety across database structures in TypeScript.",
      coverImage: images[1 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>Drizzle ORM is a lightweight, SQL-like tool that enables typescript developers to write database schemas confidently. Learn mapping, validation, and relational setups here.</p>",
      status: "published",
      readTimeMinutes: 7,
      viewCount: 302,
      likeCount: 24,
      commentCount: 3,
      publishedAt: new Date(),
    },
    {
      authorId: "user_3",
      title: "Designing for Scale: Neon Serverless Database Features",
      slug: "designing-for-scale-neon-serverless-database",
      excerpt: "Exploring connection pooling, edge runtime compatibility, and serverless Postgres scaling.",
      coverImage: images[2 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>Serverless databases scale resources automatically based on live application workloads. Check how connection pooling optimizes Cold Start delays.</p>",
      status: "published",
      readTimeMinutes: 10,
      viewCount: 89,
      likeCount: 9,
      commentCount: 1,
      publishedAt: new Date(),
    },
    {
      authorId: "user_4",
      title: "Modern Tailwind CSS Patterns and UI Design",
      slug: "modern-tailwind-css-patterns-and-ui-design",
      excerpt: "Best practices for writing responsive styling grids and custom component wrappers.",
      coverImage: images[3 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>Tailwind CSS v4 introduces new optimizations. Make your designs feel alive with micro-animations and transition filters.</p>",
      status: "published",
      readTimeMinutes: 4,
      viewCount: 420,
      likeCount: 52,
      commentCount: 4,
      publishedAt: new Date(),
    },
    {
      authorId: "user_5",
      title: "Designing the Perfect Developer Blog Layout",
      slug: "designing-the-perfect-developer-blog-layout",
      excerpt: "How content readability, spacing, and typography combine to wow readers at first glance.",
      coverImage: images[4 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>Visual consistency is critical for high engagement. Learn standard grids and layout spacing guides in this article.</p>",
      status: "published",
      readTimeMinutes: 6,
      viewCount: 175,
      likeCount: 18,
      commentCount: 1,
      publishedAt: new Date(),
    },
    {
      authorId: "user_1",
      title: "Draft Post: Future of Web Interoperability",
      slug: "future-of-web-interoperability",
      excerpt: "A draft discussing emerging container standards and browser API features.",
      coverImage: images[5 % images.length],
      content: dummyPostContent,
      contentHtml: "<p>Draft content. Browser engines are standardizing interfaces rapidly.</p>",
      status: "draft",
      readTimeMinutes: 3,
      viewCount: 0,
      likeCount: 0,
      commentCount: 0,
      publishedAt: null,
    },
  ]).returning();
  console.log(`✅ Seeded ${seededPosts.length} posts.`);

  console.log("🏷️ Seeding post tags...");
  // Connect tags to posts
  await db.insert(postTags).values([
    { postId: seededPosts[0].id, tagId: seededTags[0].id }, // Nextjs - React
    { postId: seededPosts[0].id, tagId: seededTags[1].id }, // Nextjs - Nextjs
    { postId: seededPosts[1].id, tagId: seededTags[2].id }, // Drizzle - Drizzle
    { postId: seededPosts[1].id, tagId: seededTags[3].id }, // Drizzle - Database
    { postId: seededPosts[2].id, tagId: seededTags[3].id }, // Neon - Database
    { postId: seededPosts[2].id, tagId: seededTags[6].id }, // Neon - Serverless
    { postId: seededPosts[3].id, tagId: seededTags[5].id }, // Tailwind - Tailwind
    { postId: seededPosts[4].id, tagId: seededTags[4].id }, // Blog - WebDev
  ]);
  console.log("✅ Seeded post-to-tag mappings.");

  console.log("💬 Seeding comments...");
  const seededComments = await db.insert(comments).values([
    {
      postId: seededPosts[0].id, // Nextjs post
      authorId: "user_2", // Jane
      content: "This was a highly informative read! Next.js Server Components really changed how I think about data hydration.",
      likeCount: 4,
      replyCount: 1,
    },
    {
      postId: seededPosts[0].id, // Nextjs post
      authorId: "user_3", // Alex
      content: "Great guide! How does this interact with standard edge caching rules on Vercel?",
      likeCount: 2,
      replyCount: 0,
    },
    {
      postId: seededPosts[1].id, // Drizzle post
      authorId: "user_1", // John
      content: "I've been using Drizzle for a month now and SQL-like builders feel much more intuitive than heavy ORMs.",
      likeCount: 8,
      replyCount: 0,
    },
  ]).returning();

  // Seed reply comment
  await db.insert(comments).values({
    postId: seededPosts[0].id,
    authorId: "user_1", // John replies to Jane
    parentId: seededComments[0].id,
    content: "Absolutely, Jane! Reducing the bundle size shipped to clients is a game-changer.",
    likeCount: 3,
    replyCount: 0,
  });
  console.log("✅ Seeded comments and comment replies.");

  console.log("❤️ Seeding likes...");
  await db.insert(postLikes).values([
    { userId: "user_2", postId: seededPosts[0].id },
    { userId: "user_3", postId: seededPosts[0].id },
    { userId: "user_1", postId: seededPosts[1].id },
    { userId: "user_4", postId: seededPosts[1].id },
  ]);

  await db.insert(commentLikes).values([
    { userId: "user_1", commentId: seededComments[0].id },
    { userId: "user_3", commentId: seededComments[0].id },
  ]);
  console.log("✅ Seeded likes.");

  console.log("🔖 Seeding reading list...");
  await db.insert(readingList).values([
    { userId: "user_1", postId: seededPosts[1].id }, // John saves Drizzle post
    { userId: "user_1", postId: seededPosts[3].id }, // John saves Tailwind post
    { userId: "user_2", postId: seededPosts[0].id }, // Jane saves Nextjs post
  ]);
  console.log("✅ Seeded reading list.");

  console.log("🤝 Seeding follows...");
  await db.insert(follows).values([
    { followerId: "user_1", followingId: "user_2" }, // John follows Jane
    { followerId: "user_1", followingId: "user_3" }, // John follows Alex
    { followerId: "user_2", followingId: "user_1" }, // Jane follows John
    { followerId: "user_3", followingId: "user_1" }, // Alex follows John
  ]);
  console.log("✅ Seeded user follows.");

  console.log("📁 Seeding media...");
  await db.insert(media).values([
    {
      uploaderId: "user_1",
      postId: seededPosts[0].id,
      url: images[0 % images.length],
      storageKey: "media/nextjs_cover.png",
      type: "image",
      fileSizeBytes: 124500,
    },
    {
      uploaderId: "user_2",
      postId: seededPosts[1].id,
      url: images[1 % images.length],
      storageKey: "media/drizzle_cover.png",
      type: "image",
      fileSizeBytes: 98400,
    },
  ]);
  console.log("✅ Seeded media attachments.");

  console.log("🚀 Seeding completed successfully!");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
