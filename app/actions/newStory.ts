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

function isContentEmpty(contentHtml?: string | null, content?: unknown): boolean {
  if (!contentHtml && !content) return true;
  const html = contentHtml || "";
  const text = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  const hasMedia = /<(img|iframe|video|audio)/i.test(html);
  if (text.length > 0 || hasMedia) {
    return false;
  }
  if (content && typeof content === "object") {
    const json = content as any;
    if (json.type === "doc" && Array.isArray(json.content) && json.content.length > 0) {
      const hasMeaningfulContent = json.content.some((node: any) => {
        if (node.type === "image") return true;
        if (node.text && node.text.trim().length > 0) return true;
        if (Array.isArray(node.content) && node.content.length > 0) {
          return node.content.some(
            (child: any) => child.type === "image" || (child.text && child.text.trim().length > 0)
          );
        }
        return false;
      });
      if (hasMeaningfulContent) return false;
    }
  }
  return true;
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

  // Validate fields for publishing vs saving as draft
  if (input.status === "published") {
    const missing: { field: string; label: string }[] = [];
    if (!title) missing.push({ field: "title", label: "Title" });
    if (isContentEmpty(input.contentHtml, input.content)) missing.push({ field: "content", label: "Content" });
    if (!input.coverImage || !input.coverImage.trim()) missing.push({ field: "coverImage", label: "Cover image" });
    if (!input.excerpt || !input.excerpt.trim()) missing.push({ field: "excerpt", label: "Excerpt" });
    const validTags = (input.tags || []).filter((t) => typeof t === "string" && t.trim().length > 0);
    if (validTags.length === 0) missing.push({ field: "tags", label: "Tag" });

    if (missing.length > 0) {
      if (missing.length === 1) {
        if (missing[0].field === "title") throw new Error("A title is required to publish an article.");
        if (missing[0].field === "content") throw new Error("Article content is required to publish.");
        if (missing[0].field === "coverImage") throw new Error("A cover image is required to publish an article.");
        if (missing[0].field === "excerpt") throw new Error("An excerpt is required to publish an article.");
        if (missing[0].field === "tags") throw new Error("At least one tag is required to publish an article.");
      }
      const missingLabels = missing.map((m) => m.label).join(", ");
      throw new Error(`The following fields are required to publish an article: ${missingLabels}.`);
    }
  } else {
    if (!title) {
      throw new Error("A title is required to save a draft.");
    }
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
