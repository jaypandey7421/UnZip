"use server";

import { db } from "../../db/index";
import { posts, users, tags, postTags } from "../../db/schema";
import { eq, and, ne } from "drizzle-orm";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s\W-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function calculateReadTime(text: string): number {
  const words = text.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export interface SaveStoryInput {
  postId?: string;
  title: string;
  excerpt?: string;
  coverImage?: string | null;
  content: unknown; // TipTap JSON
  contentHtml: string;
  tags?: string[];
  status: "draft" | "published";
}

export async function saveOrPublishStory(input: SaveStoryInput) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: You must be logged in to save or publish.");
  }

  // 1. Ensure user is synced to Postgres users table
  const userCheck = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (userCheck.length === 0) {
    const clerkUser = await currentUser();
    if (clerkUser) {
      const email = clerkUser.emailAddresses[0]?.emailAddress || "user@unzip.local";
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

  const title = input.title?.trim();
  if (!title) {
    throw new Error("A title is required to save or publish a story.");
  }
  const readTimeMinutes = calculateReadTime(input.contentHtml || "");

  // 2. Generate unique slug
  let baseSlug = slugify(title) || "story";
  let finalSlug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(
        input.postId
          ? and(eq(posts.slug, finalSlug), ne(posts.id, input.postId))
          : eq(posts.slug, finalSlug)
      )
      .limit(1);

    if (existing.length === 0) {
      break;
    }
    finalSlug = `${baseSlug}-${counter++}-${Math.random().toString(36).substring(2, 5)}`;
  }

  let savedPostId = input.postId;
  const now = new Date();

  // 3. Create or update the post
  if (savedPostId) {
    // Verify ownership
    const postRecord = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, savedPostId), eq(posts.authorId, userId)))
      .limit(1);

    if (postRecord.length === 0) {
      throw new Error("Post not found or unauthorized to edit.");
    }

    const updateData: any = {
      title,
      slug: finalSlug,
      excerpt: input.excerpt?.trim() || null,
      coverImage: input.coverImage || null,
      content: input.content,
      contentHtml: input.contentHtml,
      status: input.status,
      readTimeMinutes,
      updatedAt: now,
    };

    if (input.status === "published" && !postRecord[0].publishedAt) {
      updateData.publishedAt = now;
    }

    const [updated] = await db
      .update(posts)
      .set(updateData)
      .where(eq(posts.id, savedPostId))
      .returning();

    savedPostId = updated.id;
  } else {
    const [inserted] = await db
      .insert(posts)
      .values({
        authorId: userId,
        title,
        slug: finalSlug,
        excerpt: input.excerpt?.trim() || null,
        coverImage: input.coverImage || null,
        content: input.content,
        contentHtml: input.contentHtml,
        status: input.status,
        readTimeMinutes,
        publishedAt: input.status === "published" ? now : null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    savedPostId = inserted.id;
  }

  // 4. Sync tags
  if (savedPostId && input.tags && input.tags.length > 0) {
    try {
      // Remove old postTags
      await db.delete(postTags).where(eq(postTags.postId, savedPostId));

      for (const tagName of input.tags) {
        const cleanedName = tagName.trim();
        if (!cleanedName) continue;
        const tagSlug = slugify(cleanedName);

        // Find or create tag
        let tagRecord = await db
          .select()
          .from(tags)
          .where(eq(tags.slug, tagSlug))
          .limit(1);

        let tagId: string;
        if (tagRecord.length > 0) {
          tagId = tagRecord[0].id;
        } else {
          const [newTag] = await db
            .insert(tags)
            .values({
              name: cleanedName,
              slug: tagSlug,
            })
            .onConflictDoNothing()
            .returning();

          if (newTag) {
            tagId = newTag.id;
          } else {
            const fetched = await db
              .select()
              .from(tags)
              .where(eq(tags.slug, tagSlug))
              .limit(1);
            tagId = fetched[0]?.id;
          }
        }

        if (tagId) {
          await db
            .insert(postTags)
            .values({
              postId: savedPostId,
              tagId,
            })
            .onConflictDoNothing();
        }
      }
    } catch (e) {
      console.warn("Failed to sync tags:", e);
    }
  }

  // 5. Revalidate paths
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath(`/posts/${finalSlug}`);

  return {
    success: true,
    postId: savedPostId,
    slug: finalSlug,
    status: input.status,
  };
}

export async function getStoryForEdit(postId: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  const [post] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.authorId, userId)))
    .limit(1);

  if (!post) {
    return null;
  }

  // Fetch associated tags
  const associatedTags = await db
    .select({
      name: tags.name,
      slug: tags.slug,
    })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, postId));

  return {
    ...post,
    tags: associatedTags.map((t) => t.name),
  };
}
