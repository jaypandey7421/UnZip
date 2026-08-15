import { auth } from "@clerk/nextjs/server";
import { db } from "../../../db/index";
import { posts, users, readingList, follows } from "../../../db/schema";
import { eq, desc, and, count } from "drizzle-orm";
import ProfileClient from "../../../components/ProfileClient";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";

interface PageProps {
  params: Promise<{
    username: string;
  }>;
}

// Mock user fallback corresponding to Elena Rostova's reference screen
const elenaUser = {
  id: "fallback-elena",
  username: "elena_rostova",
  email: "elena@rostova.com",
  firstName: "Elena",
  lastName: "Rostova",
  imageUrl:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
  bio: "Author & Cultural Critic focusing on the intersection of technology and human focus.",
};

const elenaPosts = [
  {
    id: "fallback-1",
    title: "The Architecture of Silence",
    slug: "the-architecture-of-silence",
    excerpt:
      "Why negative space is not empty space, but the fundamental structure that gives meaning to the forms it surrounds. Exploring the psychology of visual quietness in digital interfaces.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAbGyYTaLo5XVkKoppm42hJ-lKCqKyvIq9iE3deFW6qyuFyqNWtF8mpeT_hCJtyJeXpVnfB5xz6_8Oya85dKE5qPePKy211su7cHkifX99C88KYAW-wX7fi20kBD9-bePGT-n5K5qRyh4HQ4HSkKMIL7yCT269vq6VXRLWSctNYla7nyp1JqZl_bRXHGoYtkkNdWky9hMvZ80z3b0kf9ahS5tUdTrXkVX_NI_qZrjg7GNQuWi5MZrI4",
    status: "published" as const,
    updatedAt: new Date(Date.now() - 7200000), // 2 hours ago
    contentHtml: "<p>In an era defined by incessant notification pings...</p>",
  },
  {
    id: "fallback-2",
    title: "Typographic Determinism",
    slug: "typographic-determinism",
    excerpt:
      "How the shape of the letters we read subtly alters the meaning of the words they form. An essay on the subconscious impact of functional typography in long-form reading.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAPfvWqWE55_chZNfrAWKyHx57dK13t4F8VbUtXdOZg_rnTGL7lU6bsPbYBfNyWJCt_ECsZY6qG4mLCT90nUKpaxm6UAIhWHNYZTmQbXxHzpZfKBTksiyqJv2QtB4_wIcFZ60Hw8LCuQAvbSu9SqzjfluajLJ9Nqq4trpxvsLf8tVa4uJhFQPIaPKDcT--w9lLPjVsUOtaBZxh4x9PZnpygriSZX6rZy2hjyV4M6wV5os0oM99jSxNz",
    status: "published" as const,
    updatedAt: new Date(Date.now() - 86400000), // Yesterday
    contentHtml: "<p>How the shape of the letters we read subtly alters...</p>",
  },
  {
    id: "fallback-3",
    title: "The Attention Economy Deficit",
    slug: "the-attention-economy-deficit",
    excerpt:
      "Reclaiming cognitive bandwidth in an era of infinite scroll. Strategies for cultivating deep work habits by intentionally restricting access to high-dopamine digital environments.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
    status: "published" as const,
    updatedAt: new Date(Date.now() - 259200000), // 3 days ago
    contentHtml: "<p>Reclaiming cognitive bandwidth in an era of...</p>",
  },
];

export default async function PublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const { userId } = await auth();

  let targetUser: any = null;
  let publishedPosts: any[] = [];
  let draftPosts: any[] = [];
  let readingListPosts: any[] = [];

  const isMockElena =
    username.toLowerCase() === "elena_rostova" ||
    username.toLowerCase() === "fallback-elena" ||
    username.toLowerCase() === "elena";

  if (isMockElena) {
    targetUser = elenaUser;
    publishedPosts = elenaPosts;
  } else {
    try {
      // Lookup user in database
      const dbUsers = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (dbUsers.length > 0) {
        targetUser = dbUsers[0];
      }
    } catch (e) {
      console.error("Failed to query target user profile:", e);
    }
  }

  // If user does not exist, return a styled 404 block
  if (!targetUser) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center font-body bg-surface text-on-surface">
        <h1 className="font-headline text-headline-md mb-4">
          Profile Not Found
        </h1>
        <p className="text-secondary mb-8">
          The user profile for &quot;{username}&quot; could not be located.
        </p>
        <Footer />
      </div>
    );
  }

  const isOwner = targetUser.id === userId;

  // Query database posts if not the mock Elena
  if (!isMockElena && targetUser.id) {
    try {
      publishedPosts = await db
        .select()
        .from(posts)
        .where(
          and(eq(posts.authorId, targetUser.id), eq(posts.status, "published"))
        )
        .orderBy(desc(posts.updatedAt));

      if (isOwner) {
        draftPosts = await db
          .select()
          .from(posts)
          .where(
            and(eq(posts.authorId, targetUser.id), eq(posts.status, "draft"))
          )
          .orderBy(desc(posts.updatedAt));

        const bookmarks = await db
          .select({
            id: posts.id,
            title: posts.title,
            slug: posts.slug,
            excerpt: posts.excerpt,
            coverImage: posts.coverImage,
            status: posts.status,
            updatedAt: posts.updatedAt,
            contentHtml: posts.contentHtml,
            author: {
              firstName: users.firstName,
              lastName: users.lastName,
              username: users.username,
            },
          })
          .from(readingList)
          .innerJoin(posts, eq(readingList.postId, posts.id))
          .leftJoin(users, eq(posts.authorId, users.id))
          .where(eq(readingList.userId, targetUser.id))
          .orderBy(desc(readingList.createdAt));

        readingListPosts = bookmarks;
      }
    } catch (error) {
      console.error("Failed to fetch target user posts:", error);
    }
  }

  // Fetch follow counts and check if current user is following targetUser
  let isFollowing = false;
  let followerCount = isMockElena ? 119000 : 0;
  let followingCount = isMockElena ? 416 : 0;

  if (!isMockElena && targetUser.id) {
    try {
      const [followerRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followingId, targetUser.id));

      const [followingRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followerId, targetUser.id));

      followerCount = followerRes?.count || 0;
      followingCount = followingRes?.count || 0;

      if (userId && !isOwner) {
        const followRecord = await db
          .select({ followerId: follows.followerId })
          .from(follows)
          .where(
            and(
              eq(follows.followerId, userId),
              eq(follows.followingId, targetUser.id)
            )
          )
          .limit(1);

        isFollowing = followRecord.length > 0;
      }
    } catch (error) {
      console.error("Failed to query follow stats in public profile:", error);
    }
  }

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col selection:bg-primary selection:text-on-primary">
      {/* Extracted Navbar */}
      <Navbar />

      {/* Dynamic Profile Client Tab container */}
      <ProfileClient
        user={targetUser}
        isOwner={isOwner}
        publishedPosts={publishedPosts}
        draftPosts={draftPosts}
        readingListPosts={readingListPosts}
        isFollowing={isFollowing}
        followerCount={followerCount}
        followingCount={followingCount}
        isSignedIn={!!userId}
      />

      {/* Footer component */}
      <Footer />
    </div>
  );
}
