import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "../../db/index";
import { posts, users, readingList, follows } from "../../db/schema";
import { eq, desc, and, count } from "drizzle-orm";
import ProfileClient from "../../components/ProfileClient";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { redirect } from "next/navigation";

export default async function OwnProfilePage() {
  const { userId } = await auth();
  if (!userId) {
    // If not signed in, redirect to homepage (Navbar will open sign-in modal)
    redirect("/?sign-in=true");
  }

  // 1. Fetch user from database
  let userRecord: any = null;
  try {
    const dbUser = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (dbUser.length > 0) {
      userRecord = dbUser[0];
    } else {
      // If user is authenticated in Clerk but not synced in Postgres yet, auto-sync
      const clerkUser = await currentUser();
      if (clerkUser) {
        const email = clerkUser.emailAddresses[0]?.emailAddress || "";
        const username =
          clerkUser.username ||
          email.split("@")[0] ||
          `user_${Math.random().toString(36).substring(2, 8)}`;
        const firstName = clerkUser.firstName;
        const lastName = clerkUser.lastName;
        const imageUrl = clerkUser.imageUrl;

        const inserted = await db
          .insert(users)
          .values({
            id: userId,
            username,
            email,
            firstName,
            lastName,
            imageUrl,
            bio: "Author & Digital Designer",
          })
          .returning();
        userRecord = inserted[0];
      }
    }
  } catch (error) {
    console.error("Failed to sync/lookup profile user:", error);
  }

  if (!userRecord) {
    redirect("/");
  }

  // 2. Fetch posts
  let publishedPosts: any[] = [];
  let draftPosts: any[] = [];
  let readingListPosts: any[] = [];

  try {
    publishedPosts = await db
      .select()
      .from(posts)
      .where(and(eq(posts.authorId, userId), eq(posts.status, "published")))
      .orderBy(desc(posts.updatedAt));

    draftPosts = await db
      .select()
      .from(posts)
      .where(and(eq(posts.authorId, userId), eq(posts.status, "draft")))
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
      .where(eq(readingList.userId, userId))
      .orderBy(desc(readingList.createdAt));

    readingListPosts = bookmarks;
  } catch (error) {
    console.error("Failed to query profile posts:", error);
  }

  // 3. Fetch follower and following counts
  let followerCount = 0;
  let followingCount = 0;
  try {
    const [followerRes] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followingId, userId));

    const [followingRes] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followerId, userId));

    followerCount = followerRes?.count || 0;
    followingCount = followingRes?.count || 0;
  } catch (error) {
    console.error("Failed to query follow stats:", error);
  }

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col selection:bg-primary selection:text-on-primary">
      {/* Extracted Navbar */}
      <Navbar />

      {/* Dynamic Profile Client Tab container */}
      <ProfileClient
        user={userRecord}
        isOwner={true}
        publishedPosts={publishedPosts}
        draftPosts={draftPosts}
        readingListPosts={readingListPosts}
        followerCount={followerCount}
        followingCount={followingCount}
        isSignedIn={true}
      />

      {/* Footer component */}
      <Footer />
    </div>
  );
}
