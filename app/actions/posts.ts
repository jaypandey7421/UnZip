"use server";

import { db } from "../../db/index";
import { readingList } from "../../db/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function toggleSavePost(postId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  // Validate that the postId is a valid UUID before database querying
  const isValidUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      postId
    );
  if (!isValidUuid) {
    return { saved: true };
  }

  try {
    // Check if the post is already saved in user's reading list
    const existing = await db
      .select()
      .from(readingList)
      .where(
        and(eq(readingList.userId, userId), eq(readingList.postId, postId))
      )
      .limit(1);

    if (existing.length > 0) {
      // Remove from reading list
      await db
        .delete(readingList)
        .where(
          and(eq(readingList.userId, userId), eq(readingList.postId, postId))
        );
      revalidatePath("/");
      return { saved: false };
    } else {
      // Add to reading list
      await db.insert(readingList).values({
        userId,
        postId,
      });
      revalidatePath("/");
      return { saved: true };
    }
  } catch (error) {
    console.error("Failed to toggle save post in database:", error);
    throw new Error("Failed to save post");
  }
}
