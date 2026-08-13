"use server";

import { db } from "../../db/index";
import { users } from "../../db/schema";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function updateProfile(data: {
  username?: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
}) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  try {
    const updateValues: Record<string, any> = {};
    if (data.username !== undefined) updateValues.username = data.username;
    if (data.firstName !== undefined) updateValues.firstName = data.firstName;
    if (data.lastName !== undefined) updateValues.lastName = data.lastName;
    if (data.bio !== undefined) updateValues.bio = data.bio;
    updateValues.updatedAt = new Date();

    await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, userId));

    revalidatePath("/profile");
    return { success: true };
  } catch (error) {
    console.error("Failed to update profile:", error);
    throw new Error("Failed to update profile");
  }
}
