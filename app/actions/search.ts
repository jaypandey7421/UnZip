"use server";

import { db } from "../../db/index";
import { posts, users, tags, postTags, follows } from "../../db/schema";
import { eq, desc, and, or, ilike, sql, inArray, count } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";

export interface SearchArticleResult {
  id: string;
  title: string;
  slug: string | null;
  excerpt: string | null;
  coverImage: string | null;
  readTimeMinutes: number | null;
  publishedAt: Date | string | null;
  author: {
    id: string | null;
    username: string | null;
    firstName: string | null;
    lastName: string | null;
    imageUrl: string | null;
  } | null;
}

export interface SearchAuthorResult {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  bio: string | null;
  isFollowing: boolean;
  isCurrentUser: boolean;
}

export interface SearchTopicResult {
  id: string;
  name: string;
  slug: string;
  articleCount: number;
}

export interface SearchResultsResponse {
  articles: SearchArticleResult[];
  authors: SearchAuthorResult[];
  topics: SearchTopicResult[];
  query: string;
}

/**
 * Searches posts, users (authors), and tags (topics) from the database
 */
export async function searchAll(query: string): Promise<SearchResultsResponse> {
  const trimmed = (query || "").trim();
  const { userId: currentUserId } = await auth();

  if (!trimmed) {
    return {
      articles: [],
      authors: [],
      topics: [],
      query: "",
    };
  }

  const searchPattern = `%${trimmed}%`;

  let matchedArticles: SearchArticleResult[] = [];
  let matchedAuthors: SearchAuthorResult[] = [];
  let matchedTopics: SearchTopicResult[] = [];

  // 1. Search Published Articles
  try {
    const postRows = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        readTimeMinutes: posts.readTimeMinutes,
        publishedAt: posts.publishedAt,
        author: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
        },
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId, users.id))
      .where(
        and(
          eq(posts.status, "published"),
          or(
            ilike(posts.title, searchPattern),
            ilike(posts.excerpt, searchPattern),
            ilike(posts.contentHtml, searchPattern),
            ilike(users.username, searchPattern),
            ilike(users.firstName, searchPattern),
            ilike(users.lastName, searchPattern)
          )
        )
      )
      .orderBy(desc(posts.publishedAt))
      .limit(30);

    matchedArticles = postRows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      coverImage: row.coverImage,
      readTimeMinutes: row.readTimeMinutes,
      publishedAt: row.publishedAt,
      author: row.author?.id
        ? {
            id: row.author.id,
            username: row.author.username,
            firstName: row.author.firstName,
            lastName: row.author.lastName,
            imageUrl: row.author.imageUrl,
          }
        : null,
    }));
  } catch (error) {
    console.error("Error querying articles for search:", error);
  }

  // 2. Search Authors
  try {
    const userRows = await db
      .select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        imageUrl: users.imageUrl,
        bio: users.bio,
      })
      .from(users)
      .where(
        or(
          ilike(users.username, searchPattern),
          ilike(users.firstName, searchPattern),
          ilike(users.lastName, searchPattern),
          ilike(users.bio, searchPattern),
          sql`CONCAT(${users.firstName}, ' ', ${users.lastName}) ILIKE ${searchPattern}`
        )
      )
      .limit(30);

    // Determine follow status for current logged in user
    let followedSet = new Set<string>();
    if (currentUserId && userRows.length > 0) {
      const userIds = userRows.map((u) => u.id);
      try {
        const followRows = await db
          .select({ followingId: follows.followingId })
          .from(follows)
          .where(
            and(
              eq(follows.followerId, currentUserId),
              inArray(follows.followingId, userIds)
            )
          );
        followedSet = new Set(followRows.map((r) => r.followingId));
      } catch (e) {
        console.error("Error querying follow status in search:", e);
      }
    }

    matchedAuthors = userRows.map((u) => ({
      id: u.id,
      username: u.username,
      firstName: u.firstName,
      lastName: u.lastName,
      imageUrl: u.imageUrl,
      bio: u.bio,
      isFollowing: followedSet.has(u.id),
      isCurrentUser: currentUserId === u.id,
    }));
  } catch (error) {
    console.error("Error querying authors for search:", error);
  }

  // 3. Search Topics / Tags
  try {
    const tagRows = await db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
        articleCount: count(posts.id),
      })
      .from(tags)
      .leftJoin(postTags, eq(tags.id, postTags.tagId))
      .leftJoin(
        posts,
        and(eq(postTags.postId, posts.id), eq(posts.status, "published"))
      )
      .where(
        or(
          ilike(tags.name, searchPattern),
          ilike(tags.slug, searchPattern)
        )
      )
      .groupBy(tags.id, tags.name, tags.slug)
      .orderBy(desc(count(posts.id)))
      .limit(30);

    matchedTopics = tagRows.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      articleCount: Number(t.articleCount) || 0,
    }));
  } catch (error) {
    console.error("Error querying topics for search:", error);
  }

  return {
    articles: matchedArticles,
    authors: matchedAuthors,
    topics: matchedTopics,
    query: trimmed,
  };
}
