"use server";

import { db } from "../../db/index";
import { users, follows } from "../../db/schema";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq, and, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";

/**
 * Toggles follow state between current user and target user
 */
export async function toggleFollowUser(targetUserId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: You must be logged in to follow users.");
  }

  if (userId === targetUserId) {
    throw new Error("You cannot follow yourself.");
  }

  // Gracefully handle fallback mock users for preview testing
  if (targetUserId.startsWith("fallback-")) {
    return { following: true };
  }

  try {
    // 1. Ensure the current user exists in the Postgres users table
    const userCheck = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (userCheck.length === 0) {
      const clerkUser = await currentUser();
      if (clerkUser) {
        const email =
          clerkUser.emailAddresses[0]?.emailAddress || "user@unzip.local";
        const username =
          clerkUser.username ||
          email.split("@")[0] ||
          `user_${Math.random().toString(36).substring(2, 8)}`;

        await db
          .insert(users)
          .values({
            id: userId,
            username,
            email,
            firstName: clerkUser.firstName,
            lastName: clerkUser.lastName,
            imageUrl: clerkUser.imageUrl,
            bio: "Author & Digital Thinker",
          })
          .onConflictDoNothing();
      }
    }

    // 2. Check if target user exists in users table
    const targetCheck = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (targetCheck.length === 0) {
      // If target user record is not in database, cannot follow in database
      return { following: false };
    }

    // 3. Check existing follow record
    const existingFollow = await db
      .select()
      .from(follows)
      .where(
        and(
          eq(follows.followerId, userId),
          eq(follows.followingId, targetUserId)
        )
      )
      .limit(1);

    if (existingFollow.length > 0) {
      // Unfollow
      await db
        .delete(follows)
        .where(
          and(
            eq(follows.followerId, userId),
            eq(follows.followingId, targetUserId)
          )
        );

      revalidatePath("/profile");
      if (targetCheck[0].username) {
        revalidatePath(`/profile/${targetCheck[0].username}`);
      }
      return { following: false };
    } else {
      // Follow
      await db.insert(follows).values({
        followerId: userId,
        followingId: targetUserId,
      });

      revalidatePath("/profile");
      if (targetCheck[0].username) {
        revalidatePath(`/profile/${targetCheck[0].username}`);
      }
      return { following: true };
    }
  } catch (error) {
    console.error("Failed to toggle follow status in database:", error);
    throw new Error("Failed to update follow status");
  }
}

/**
 * Gets follower/following counts and follow state for a user
 */
export async function getFollowStats(targetUserId: string) {
  const { userId } = await auth();

  if (targetUserId.startsWith("fallback-")) {
    return {
      followerCount: 119000,
      followingCount: 416,
      isFollowing: false,
    };
  }

  try {
    const [followerRes] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followingId, targetUserId));

    const [followingRes] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followerId, targetUserId));

    let isFollowing = false;
    if (userId && userId !== targetUserId) {
      const followRecord = await db
        .select({ followerId: follows.followerId })
        .from(follows)
        .where(
          and(
            eq(follows.followerId, userId),
            eq(follows.followingId, targetUserId)
          )
        )
        .limit(1);

      isFollowing = followRecord.length > 0;
    }

    return {
      followerCount: followerRes?.count || 0,
      followingCount: followingRes?.count || 0,
      isFollowing,
    };
  } catch (error) {
    console.error("Failed to fetch follow stats:", error);
    return {
      followerCount: 0,
      followingCount: 0,
      isFollowing: false,
    };
  }
}
