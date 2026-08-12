"use server";

import { db } from "../../db/index";
import { comments } from "../../db/schema";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function addComment(postId: string, content: string) {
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
    await db.insert(comments).values({
      postId,
      authorId: userId,
      content,
    });
    // Revalidate paths to update cache
    revalidatePath(`/posts/${postId}`);
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to add comment in database:", error);
    throw new Error("Failed to add comment");
  }
}
