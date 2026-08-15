"use server";

import { db } from "../../db/index";
import { comments, commentLikes, users, posts } from "../../db/schema";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

/**
 * Ensures the authenticated Clerk user is present in the Postgres users table
 */
async function ensureUserExists(userId: string) {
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
}

export async function addComment(postId: string, content: string, parentId?: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  if (!content || content.trim().length === 0) {
    throw new Error("Comment cannot be empty");
  }

  // Validate that the postId is a valid UUID
  const isValidUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      postId
    );
  if (!isValidUuid) {
    // For fallback mock posts, succeed silently without database operations
    return { success: true };
  }

  try {
    await ensureUserExists(userId);

    const [inserted] = await db
      .insert(comments)
      .values({
        postId,
        authorId: userId,
        content: content.trim(),
        parentId: parentId || null,
      })
      .returning();

    // Increment reply count on parent comment if this is a reply
    if (parentId) {
      const isParentUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          parentId
        );
      if (isParentUuid) {
        await db
          .update(comments)
          .set({
            replyCount: sql`${comments.replyCount} + 1`,
          })
          .where(eq(comments.id, parentId));
      }
    }

    // Increment comment count on the post
    await db
      .update(posts)
      .set({
        commentCount: sql`${posts.commentCount} + 1`,
      })
      .where(eq(posts.id, postId));

    // Revalidate paths to update cache
    const postRecord = await db
      .select({ slug: posts.slug })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);

    if (postRecord[0]?.slug) {
      revalidatePath(`/posts/${postRecord[0].slug}`);
    }
    revalidatePath(`/posts/${postId}`);
    revalidatePath("/");
    return { success: true, comment: inserted };
  } catch (error) {
    console.error("Failed to add comment in database:", error);
    throw new Error("Failed to add comment");
  }
}

/**
 * Toggles like state on a comment or reply
 */
export async function toggleLikeComment(commentId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: You must be logged in to like a comment.");
  }

  // Validate that the commentId is a valid UUID
  const isValidUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      commentId
    );
  if (!isValidUuid) {
    // For fallback mock comments, return success
    return { liked: true, likeCount: 13 };
  }

  try {
    await ensureUserExists(userId);

    // Fetch comment to get postId and current likeCount
    const commentRecord = await db
      .select({
        id: comments.id,
        postId: comments.postId,
        likeCount: comments.likeCount,
      })
      .from(comments)
      .where(eq(comments.id, commentId))
      .limit(1);

    if (commentRecord.length === 0) {
      throw new Error("Comment not found");
    }

    const currentComment = commentRecord[0];

    // Check if user already liked the comment
    const existing = await db
      .select()
      .from(commentLikes)
      .where(
        and(
          eq(commentLikes.userId, userId),
          eq(commentLikes.commentId, commentId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      // Unlike comment: delete from commentLikes and decrement counter
      await db
        .delete(commentLikes)
        .where(
          and(
            eq(commentLikes.userId, userId),
            eq(commentLikes.commentId, commentId)
          )
        );

      const [updatedComment] = await db
        .update(comments)
        .set({
          likeCount: sql`GREATEST(${comments.likeCount} - 1, 0)`,
        })
        .where(eq(comments.id, commentId))
        .returning({ likeCount: comments.likeCount });

      // Fetch post slug to revalidate path
      const postRecord = await db
        .select({ slug: posts.slug })
        .from(posts)
        .where(eq(posts.id, currentComment.postId))
        .limit(1);

      if (postRecord[0]?.slug) {
        revalidatePath(`/posts/${postRecord[0].slug}`);
      }
      revalidatePath(`/posts/${currentComment.postId}`);

      return {
        liked: false,
        likeCount:
          updatedComment?.likeCount ??
          Math.max(0, currentComment.likeCount - 1),
      };
    } else {
      // Like comment: insert into commentLikes and increment counter
      await db.insert(commentLikes).values({
        userId,
        commentId,
      });

      const [updatedComment] = await db
        .update(comments)
        .set({
          likeCount: sql`${comments.likeCount} + 1`,
        })
        .where(eq(comments.id, commentId))
        .returning({ likeCount: comments.likeCount });

      const postRecord = await db
        .select({ slug: posts.slug })
        .from(posts)
        .where(eq(posts.id, currentComment.postId))
        .limit(1);

      if (postRecord[0]?.slug) {
        revalidatePath(`/posts/${postRecord[0].slug}`);
      }
      revalidatePath(`/posts/${currentComment.postId}`);

      return {
        liked: true,
        likeCount: updatedComment?.likeCount ?? currentComment.likeCount + 1,
      };
    }
  } catch (error) {
    console.error("Failed to toggle like on comment:", error);
    throw new Error("Failed to update comment like");
  }
}
