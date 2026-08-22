import { auth } from "@clerk/nextjs/server";
import { db } from "../../db/index";
import { posts, users, readingList, follows, tags, postTags } from "../../db/schema";
import { eq, desc, and, inArray } from "drizzle-orm";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FeedView from "@/components/FeedView";
import FollowButton from "@/components/FollowButton";
import Link from "next/link";
import Image from "next/image";

export default async function FeedPage() {
  const { userId } = await auth();

  // Query user's reading list to find which posts are saved
  let savedPostIds = new Set<string>();
  if (userId) {
    try {
      const saved = await db
        .select({ postId: readingList.postId })
        .from(readingList)
        .where(eq(readingList.userId, userId));
      savedPostIds = new Set(saved.map((s) => s.postId));
    } catch (e) {
      console.error("Failed to query reading list:", e);
    }
  }

  // Query users that the current user follows
  let followedUserIds: string[] = [];
  if (userId) {
    try {
      const followRows = await db
        .select({ followingId: follows.followingId })
        .from(follows)
        .where(eq(follows.followerId, userId));
      followedUserIds = followRows.map((f) => f.followingId);
    } catch (e) {
      console.error("Failed to query followed users:", e);
    }
  }

  // Query The Quiet Feed (latest published posts across the entire platform)
  let quietFeedPosts: any[] = [];
  try {
    const dbQuietPosts = await db
      .select({
        id: posts.id,
        slug: posts.slug,
        title: posts.title,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        publishedAt: posts.publishedAt,
        readTimeMinutes: posts.readTimeMinutes,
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
      .where(eq(posts.status, "published"))
      .orderBy(desc(posts.publishedAt))
      .limit(30);

    if (dbQuietPosts.length > 0) {
      const postIds = dbQuietPosts.map((p) => p.id);
      const tagRows = await db
        .select({
          postId: postTags.postId,
          tagId: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(inArray(postTags.postId, postIds));

      quietFeedPosts = dbQuietPosts.map((p) => ({
        ...p,
        tags: tagRows
          .filter((t) => t.postId === p.id)
          .map((t) => t.name),
      }));
    }
  } catch (error) {
    console.error("Failed to query quiet feed posts from database:", error);
  }

  // Query For You feed (posts from authors the user follows)
  let forYouPosts: any[] = [];
  if (userId && followedUserIds.length > 0) {
    try {
      const dbForYouPosts = await db
        .select({
          id: posts.id,
          slug: posts.slug,
          title: posts.title,
          excerpt: posts.excerpt,
          coverImage: posts.coverImage,
          publishedAt: posts.publishedAt,
          readTimeMinutes: posts.readTimeMinutes,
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
            inArray(posts.authorId, followedUserIds)
          )
        )
        .orderBy(desc(posts.publishedAt))
        .limit(30);

      if (dbForYouPosts.length > 0) {
        const postIds = dbForYouPosts.map((p) => p.id);
        const tagRows = await db
          .select({
            postId: postTags.postId,
            tagId: tags.id,
            name: tags.name,
            slug: tags.slug,
          })
          .from(postTags)
          .innerJoin(tags, eq(postTags.tagId, tags.id))
          .where(inArray(postTags.postId, postIds));

        forYouPosts = dbForYouPosts.map((p) => ({
          ...p,
          tags: tagRows
            .filter((t) => t.postId === p.id)
            .map((t) => t.name),
        }));
      }
    } catch (error) {
      console.error("Failed to query for-you posts from database:", error);
    }
  }

  // Fallback posts if database has no published articles
  const fallbackPosts = [
    {
      id: "fallback-1",
      slug: "the-architecture-of-silence",
      title: "The Architecture of Silence",
      excerpt:
        "Why negative space is not empty space, but the fundamental structure that gives meaning to the forms it surrounds. Exploring the psychology of visual quietness in digital interfaces.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAbGyYTaLo5XVkKoppm42hJ-lKCqKyvIq9iE3deFW6qyuFyqNWtF8mpeT_hCJtyJeXpVnfB5xz6_8Oya85dKE5qPePKy211su7cHkifX99C88KYAW-wX7fi20kBD9-bePGT-n5K5qRyh4HQ4HSkKMIL7yCT269vq6VXRLWSctNYla7nyp1JqZl_bRXHGoYtkkNdWky9hMvZ80z3b0kf9ahS5tUdTrXkVX_NI_qZrjg7GNQuWi5MZrI4",
      publishedAt: new Date("2024-10-12"),
      category: "Design Theory",
      tags: ["Design Theory", "Minimalism"],
      readTimeMinutes: 5,
      author: {
        id: "author-dieter",
        username: "dieter_rams",
        firstName: "Dieter",
        lastName: "Rams",
        imageUrl: null,
      },
    },
    {
      id: "fallback-2",
      slug: "typographic-determinism",
      title: "Typographic Determinism",
      excerpt:
        "How the shape of the letters we read subtly alters the meaning of the words they form. An essay on the subconscious impact of functional typography in long-form reading.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAPfvWqWE55_chZNfrAWKyHx57dK13t4F8VbUtXdOZg_rnTGL7lU6bsPbYBfNyWJCt_ECsZY6qG4mLCT90nUKpaxm6UAIhWHNYZTmQbXxHzpZfKBTksiyqJv2QtB4_wIcFZ60Hw8LCuQAvbSu9SqzjfluajLJ9Nqq4trpxvsLf8tVa4uJhFQPIaPKDcT--w9lLPjVsUOtaBZxh4x9PZnpygriSZX6rZy2hjyV4M6wV5os0oM99jSxNz",
      publishedAt: new Date("2024-10-10"),
      category: "Philosophy",
      tags: ["Philosophy", "Typography"],
      readTimeMinutes: 7,
      author: {
        id: "author-john",
        username: "typesetter",
        firstName: "Gutenberg",
        lastName: "John",
        imageUrl: null,
      },
    },
    {
      id: "fallback-3",
      slug: "the-attention-economy-deficit",
      title: "The Attention Economy Deficit",
      excerpt:
        "Reclaiming cognitive bandwidth in an era of infinite scroll. Strategies for cultivating deep work habits by intentionally restricting access to high-dopamine digital environments.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
      publishedAt: new Date("2024-10-05"),
      category: "Culture",
      tags: ["Culture", "Focus"],
      readTimeMinutes: 10,
      author: {
        id: "author-mark",
        username: "calm_tech",
        firstName: "Mark",
        lastName: "Weiser",
        imageUrl: null,
      },
    },
  ];

  const displayQuietFeed =
    quietFeedPosts.length > 0 ? quietFeedPosts : fallbackPosts;

  // Query authors to follow for the sidebar
  let suggestedAuthors: any[] = [];
  try {
    const dbAuthors = await db
      .select({
        id: users.id,
        username: users.username,
        firstName: users.firstName,
        lastName: users.lastName,
        imageUrl: users.imageUrl,
        bio: users.bio,
      })
      .from(users)
      .limit(6);

    const filtered = dbAuthors.filter((u) => u.id !== userId);
    suggestedAuthors = filtered.map((author) => ({
      ...author,
      isFollowing: followedUserIds.includes(author.id),
    }));
  } catch (e) {
    console.error("Failed to query suggested authors:", e);
  }

  const fallbackAuthors = [
    {
      id: "fallback-author-1",
      username: "elena_rostova",
      firstName: "Elena",
      lastName: "Rostova",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDfbxV-lO55YTLN-JfveMTB-oaIW4PtJMtcZpIMIs13G_CeFBhNYHrf9I30oB0jJfSoR_78lYxP_WX0VFmzRfilnoMdKJTROn5mT7QBNplOj-6PtsT1ZQjKRUTNlhIU7W2LKGY2EzdeWhtJhzLCNHVXeWwOv-1xGgmX-HZwQCV_W4BKXAxVb5qTsUTsiimQIlRyG0i7YBD7emVEZNaUflN21i4nt2RHdU9ONtXsEB1AOLVM9a93ewZD",
      bio: "Exploring brutalist interfaces, negative space, and digital quietude.",
      isFollowing: false,
    },
    {
      id: "fallback-author-2",
      username: "marcus_chen",
      firstName: "Marcus",
      lastName: "Chen",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
      bio: "Systems architect writing about focus, cognitive load, and intentional design.",
      isFollowing: false,
    },
    {
      id: "fallback-author-3",
      username: "julian_bates",
      firstName: "Julian",
      lastName: "Bates",
      imageUrl:
        "https://lh3.googleusercontent.com/aida/AP1WRLsAQWZexCxebnPBzUWFceVuLQJbNJ8zWwHp9RFd3UVOrtYMx2DuoUrcv_WAZ0lD8f5LhlsZm124Pr87zBaiKISy1YCCkeAwzIKpoFAX0Rip2P-TjeYvvXMd7UoC7xwdDtGv9BDe8p3a7TNjY7ATANiIPLnzbdD8BZC9LecwHkcqr6EGwfedmUgLVTGWhylMqGWo9mAC4QV9SEc5daLApewoSk3eqRVqZKVAdHQly8HCmSXMTuZ9z702bdQ",
      bio: "Intersections of modern Stoicism and cognitive bandwidth.",
      isFollowing: false,
    },
  ];

  const displayAuthors =
    suggestedAuthors.length > 0 ? suggestedAuthors : fallbackAuthors;

  const topicVectors = [
    "Minimalism",
    "Architecture",
    "Digital Philosophy",
    "Focus",
    "Typography",
    "Quiet Tech",
    "Stoicism",
    "Essays",
  ];

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen selection:bg-primary selection:text-on-primary">
      {/* TopNavBar */}
      <Navbar />

      {/* Feed Layout */}
      <main className="pt-28 pb-20 px-5 md:px-16 max-w-[1280px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left Column: Feed Tabs (For You & The Quiet Feed) */}
          <div className="lg:col-span-8">
            <FeedView
              forYouPosts={forYouPosts}
              quietFeedPosts={displayQuietFeed}
              savedPostIds={Array.from(savedPostIds)}
              isSignedIn={!!userId}
              hasFollowing={followedUserIds.length > 0}
            />
          </div>

          {/* Right Column: Authors to Follow & Topic Vectors */}
          <aside className="lg:col-span-4 flex flex-col gap-10">
            {/* Authors to Follow Card */}
            <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/30">
              <h2 className="font-label text-[12px] uppercase tracking-widest text-secondary font-semibold mb-6">
                Authors to Follow
              </h2>
              <div className="flex flex-col gap-5">
                {displayAuthors.map((author, aIdx) => {
                  const authorName =
                    author.firstName && author.lastName
                      ? `${author.firstName} ${author.lastName}`
                      : author.firstName || author.username || "Author";

                  const isOwnAccount = userId && author.id === userId;

                  return (
                    <div
                      key={author.id || aIdx}
                      className="flex items-start justify-between gap-3 pb-4 border-b border-outline-variant/20 last:border-b-0 last:pb-0"
                    >
                      <Link
                        href={`/profile/${author.username || ""}`}
                        className="flex items-start gap-3 flex-1 group"
                      >
                        {author.imageUrl ? (
                          <Image
                            src={author.imageUrl}
                            alt={authorName}
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-full object-cover border border-outline-variant/30 shrink-0 group-hover:opacity-80 transition-opacity"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-xs font-bold shrink-0 text-primary">
                            {authorName[0].toUpperCase()}
                          </div>
                        )}
                        <div className="flex flex-col">
                          <h3 className="font-display text-[15px] font-bold text-primary group-hover:text-secondary transition-colors">
                            {authorName}
                          </h3>
                          {author.bio && (
                            <p className="font-body text-[13px] leading-[1.4] text-secondary line-clamp-2">
                              {author.bio}
                            </p>
                          )}
                        </div>
                      </Link>

                      {!isOwnAccount && (
                        <div className="shrink-0 pt-0.5">
                          <FollowButton
                            targetUserId={author.id}
                            initialIsFollowing={author.isFollowing}
                            isSignedIn={!!userId}
                            className="px-3.5 py-1 text-xs border border-primary text-primary font-label uppercase tracking-wider rounded hover:bg-primary hover:text-on-primary transition-all cursor-pointer inline-flex items-center justify-center"
                            followingClassName="px-3.5 py-1 text-xs border border-outline-variant bg-surface-container text-primary font-label uppercase tracking-wider rounded hover:border-error hover:text-error transition-all cursor-pointer inline-flex items-center justify-center"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Current Vectors / Trending Topics */}
            <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant/30">
              <h2 className="font-label text-[12px] uppercase tracking-widest text-secondary font-semibold mb-4">
                Topics You May Like
              </h2>
              <div className="flex flex-wrap gap-2">
                {topicVectors.map((tag) => (
                  <span
                    key={tag}
                    className="px-3.5 py-1.5 bg-surface-container-low text-primary font-label text-[12px] uppercase tracking-wider rounded-lg hover:bg-surface-container transition-colors cursor-pointer border border-outline-variant/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
