"use server";

import { db } from "../../db/index";
import { posts } from "../../db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function deletePost(postId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  // Fallback mockup posts cannot be deleted in database
  if (postId.startsWith("fallback")) {
    return { success: true };
  }

  try {
    await db
      .delete(posts)
      .where(and(eq(posts.id, postId), eq(posts.authorId, userId)));

    revalidatePath("/profile");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete article/draft:", error);
    throw new Error("Failed to delete post");
  }
}
