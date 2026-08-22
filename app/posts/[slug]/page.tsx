import Navbar from "../../../components/Navbar";
import ReadingProgressBar from "../../../components/ReadingProgressBar";
import CommentForm from "../../../components/CommentForm";
import SaveButton from "../../../components/SaveButton";
import LikeButton from "../../../components/LikeButton";
import FollowButton from "../../../components/FollowButton";
import CommentItem from "../../../components/CommentItem";
import { db } from "../../../db/index";
import {
  posts,
  users,
  comments,
  readingList,
  follows,
  postLikes,
  commentLikes,
  tags,
  postTags,
} from "../../../db/schema";
import { eq, desc, and, ne, count, inArray } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import Image from "next/image";
import Footer from "@/components/Footer";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const { userId } = await auth();

  let post: any = null;

  try {
    // 1. Attempt to query by slug
    const result = await db
      .select({
        id: posts.id,
        authorId: posts.authorId,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        contentHtml: posts.contentHtml,
        status: posts.status,
        readTimeMinutes: posts.readTimeMinutes,
        viewCount: posts.viewCount,
        likeCount: posts.likeCount,
        commentCount: posts.commentCount,
        publishedAt: posts.publishedAt,
        author: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
          bio: users.bio,
        },
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.slug, slug))
      .limit(1);

    if (result.length > 0) {
      post = result[0];
    } else {
      // 2. Attempt to query by uuid if slug is in UUID format
      const isValidUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          slug
        );
      if (isValidUuid) {
        const resultById = await db
          .select({
            id: posts.id,
            authorId: posts.authorId,
            title: posts.title,
            slug: posts.slug,
            excerpt: posts.excerpt,
            coverImage: posts.coverImage,
            contentHtml: posts.contentHtml,
            status: posts.status,
            readTimeMinutes: posts.readTimeMinutes,
            viewCount: posts.viewCount,
            likeCount: posts.likeCount,
            commentCount: posts.commentCount,
            publishedAt: posts.publishedAt,
            author: {
              id: users.id,
              username: users.username,
              firstName: users.firstName,
              lastName: users.lastName,
              imageUrl: users.imageUrl,
              bio: users.bio,
            },
          })
          .from(posts)
          .leftJoin(users, eq(posts.authorId, users.id))
          .where(eq(posts.id, slug))
          .limit(1);

        if (resultById.length > 0) {
          post = resultById[0];
        }
      }
    }
  } catch (error) {
    console.error("Failed to query article from database:", error);
  }

  // If no article found in database, render 404
  if (!post) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center font-body bg-surface text-on-surface">
        <h1 className="font-headline text-headline-md mb-4">
          Article Not Found
        </h1>
        <p className="text-secondary mb-8">
          The requested article could not be located.
        </p>
        <Link
          href="/"
          className="border border-primary text-primary px-6 py-2 hover:bg-primary hover:text-on-primary transition-all font-label text-label-md"
        >
          Back to Homepage
        </Link>
      </div>
    );
  }

  // Fetch comments
  let postComments: any[] = [];
  try {
    const dbComments = await db
      .select({
        id: comments.id,
        authorId: comments.authorId,
        content: comments.content,
        createdAt: comments.createdAt,
        isEdited: comments.isEdited,
        deletedAt: comments.deletedAt,
        likeCount: comments.likeCount,
        parentId: comments.parentId,
        author: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
        },
      })
      .from(comments)
      .leftJoin(users, eq(comments.authorId, users.id))
      .where(eq(comments.postId, post.id))
      .orderBy(desc(comments.createdAt));

    // Query which comments/replies the user has liked
    let likedCommentIds = new Set<string>();
    if (userId && dbComments.length > 0) {
      try {
        const userCommentLikes = await db
          .select({ commentId: commentLikes.commentId })
          .from(commentLikes)
          .where(
            and(
              eq(commentLikes.userId, userId),
              inArray(
                commentLikes.commentId,
                dbComments.map((c) => c.id)
              )
            )
          );
        likedCommentIds = new Set(
          userCommentLikes.map((cl) => cl.commentId)
        );
      } catch (e) {
        console.error("Failed to query user comment likes:", e);
      }
    }

    // Separate parent comments and replies (one nested tier)
    const parents = dbComments.filter((c) => !c.parentId);
    postComments = parents.map((parent) => ({
      ...parent,
      isLiked: likedCommentIds.has(parent.id),
      replies: dbComments
        .filter((c) => c.parentId === parent.id)
        .map((reply) => ({
          ...reply,
          isLiked: likedCommentIds.has(reply.id),
          isAuthor: reply.author?.username === post.author?.username,
        })),
    }));
  } catch (error) {
    console.error("Failed to query article comments:", error);
  }

  // Fetch reading list bookmark state
  let isSaved = false;
  let savedPostIds = new Set<string>();
  if (userId) {
    try {
      const saved = await db
        .select({ postId: readingList.postId })
        .from(readingList)
        .where(eq(readingList.userId, userId));
      savedPostIds = new Set(saved.map((s) => s.postId));
      isSaved = savedPostIds.has(post.id);
    } catch (e) {
      console.error("Failed to check reading list bookmark:", e);
    }
  }

  // Fetch post like state
  let isLiked = false;
  if (userId) {
    try {
      const likedRecord = await db
        .select({ userId: postLikes.userId })
        .from(postLikes)
        .where(
          and(
            eq(postLikes.userId, userId),
            eq(postLikes.postId, post.id)
          )
        )
        .limit(1);
      isLiked = likedRecord.length > 0;
    } catch (e) {
      console.error("Failed to check like status:", e);
    }
  }

  // Fetch tags for current post
  let postTagsList: { id: string; name: string; slug: string }[] = [];
  try {
    postTagsList = await db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(eq(postTags.postId, post.id));
  } catch (e) {
    console.error("Failed to query post tags:", e);
  }

  const postCategory = postTagsList[0]?.name || "Essays";

  // Fetch "Read Next" recommended articles (dynamic from DB excluding current post)
  let recommendedPosts: any[] = [];
  try {
    const dbRecommendedPosts = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        publishedAt: posts.publishedAt,
        readTimeMinutes: posts.readTimeMinutes,
        author: {
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
        },
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId, users.id))
      .where(and(eq(posts.status, "published"), ne(posts.id, post.id)))
      .orderBy(desc(posts.publishedAt))
      .limit(3);

    if (dbRecommendedPosts.length > 0) {
      const recPostIds = dbRecommendedPosts.map((p) => p.id);
      const recPostTags = await db
        .select({
          postId: postTags.postId,
          tagId: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(inArray(postTags.postId, recPostIds));

      recommendedPosts = dbRecommendedPosts.map((p) => ({
        ...p,
        tags: recPostTags
          .filter((t) => t.postId === p.id)
          .map((t) => t.name),
      }));
    }
  } catch (error) {
    console.error("Failed to query recommended posts:", error);
  }

  // Fetch author follow status and counts
  const authorId = post.author?.id || post.authorId || null;
  const isOwnPost = Boolean(userId && authorId && userId === authorId);

  let isFollowingAuthor = false;
  let authorFollowerCount = 0;
  let authorFollowingCount = 0;

  if (authorId) {
    try {
      const [followerRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followingId, authorId));

      const [followingRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followerId, authorId));

      authorFollowerCount = followerRes?.count || 0;
      authorFollowingCount = followingRes?.count || 0;

      if (userId && !isOwnPost) {
        const followRecord = await db
          .select({ followerId: follows.followerId })
          .from(follows)
          .where(
            and(
              eq(follows.followerId, userId),
              eq(follows.followingId, authorId)
            )
          )
          .limit(1);

        isFollowingAuthor = followRecord.length > 0;
      }
    } catch (error) {
      console.error("Failed to query author follow stats:", error);
    }
  }

  const formattedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    : "Recently published";

  const cleanAuthorBio = post.author?.bio || "Author on Unzip";
  const cleanAuthorName =
    post.author?.firstName && post.author?.lastName
      ? `${post.author.firstName} ${post.author.lastName}`
      : post.author?.firstName || post.author?.username || "Author";

  const totalComments =
    postComments.length +
    postComments.reduce((acc, c) => acc + (c.replies?.length || 0), 0);

  const getCleanCoverImage = (url: string | null) => {
    if (!url || url.includes("proton.me")) {
      return "/img/fallbackImage.jpg";
    }
    return url;
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen selection:bg-primary selection:text-on-primary">
      {/* Scroll Reading Progress Bar */}
      <ReadingProgressBar />

      {/* Extracted Navbar */}
      <Navbar />

      {/* Main Content Reader Container */}
      <main className="max-w-[720px] mx-auto px-4 sm:px-6 md:px-8 py-10 sm:py-16 md:py-24">
        <article>
          <header className="mb-10 sm:mb-16">
            <div className="flex flex-wrap items-center gap-2 text-secondary font-label text-xs sm:text-[13px] leading-normal mb-3 sm:mb-4">
              <span className="uppercase tracking-widest text-primary font-semibold">
                {postCategory}
              </span>
              <span>—</span>
              <time>{formattedDate}</time>
              {post.readTimeMinutes && (
                <>
                  <span>·</span>
                  <span>{post.readTimeMinutes} min read</span>
                </>
              )}
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-bold leading-[1.15] md:leading-[1.1] tracking-tight text-primary mb-6 sm:mb-8 break-words">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-b border-outline-variant/30 py-3.5 sm:py-4">
              <Link
                href={`/profile/${post.author?.username || ""}`}
                className="flex items-center gap-3 sm:gap-4 hover:opacity-85 transition-opacity min-w-0 flex-1"
              >
                {post.author?.imageUrl ? (
                  <Image
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover shrink-0"
                    src={post.author.imageUrl}
                    alt={cleanAuthorName}
                    width={48}
                    height={48}
                  />
                ) : (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-secondary-container flex items-center justify-center text-sm font-bold shrink-0">
                    {(cleanAuthorName || "A")[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-label text-sm sm:text-[15px] font-medium leading-[1.2] tracking-wide text-primary truncate">
                    {cleanAuthorName}
                  </div>
                  <div className="font-label text-xs sm:text-[13px] leading-normal text-secondary truncate max-w-[180px] sm:max-w-xs md:max-w-md">
                    {cleanAuthorBio}
                  </div>
                </div>
              </Link>
              {!isOwnPost && authorId && (
                <FollowButton
                  targetUserId={authorId}
                  initialIsFollowing={isFollowingAuthor}
                  isSignedIn={!!userId}
                  className="bg-primary text-on-primary font-label text-xs px-3.5 sm:px-4 py-1.5 rounded-DEFAULT hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center justify-center shrink-0"
                  followingClassName="border border-outline-variant text-primary font-label text-xs px-3.5 sm:px-4 py-1.5 rounded-DEFAULT hover:border-error hover:text-error transition-colors cursor-pointer inline-flex items-center justify-center bg-transparent shrink-0"
                />
              )}
            </div>
          </header>

          {/* Featured Image */}
          {post.coverImage && (
            <div className="w-full mb-8 sm:mb-12 overflow-hidden bg-surface-container rounded-sm shadow-sm relative aspect-[16/9] max-h-[280px] sm:max-h-[400px] md:max-h-[500px]">
              <Image
                className="object-cover"
                src={getCleanCoverImage(post.coverImage)}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 720px"
              />
            </div>
          )}

          {/* Render article HTML directly */}
          <div
            className="prose-content font-body text-base sm:text-[18px] leading-[1.75] sm:leading-[1.8] space-y-6 sm:space-y-8 text-[#444748] select-text break-words"
            dangerouslySetInnerHTML={{
              __html: post.contentHtml || `<p>${post.excerpt || ""}</p>`,
            }}
          />

          {/* Tags list */}
          {postTagsList.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-8 sm:mt-12 pt-6 border-t border-outline-variant/20">
              {postTagsList.map((tag) => (
                <span
                  key={tag.id}
                  className="font-label text-xs px-3 py-1 bg-surface-container rounded-full text-secondary"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </article>

        {/* Interaction Bar */}
        <div className="mt-16 sm:mt-24 md:mt-32 pt-6 sm:pt-8 border-t border-outline-variant/30 flex items-center justify-between gap-4">
          <LikeButton
            postId={post.id}
            initialLiked={isLiked}
            initialLikeCount={post.likeCount || 0}
            isSignedIn={!!userId}
          />
          <div className="flex gap-3 sm:gap-4">
            <button
              type="button"
              className="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-[#626262] hover:border-primary hover:text-primary hover:scale-105 transition-all cursor-pointer"
              aria-label="Share story"
            >
              <span className="material-symbols-outlined text-sm">share</span>
            </button>
            {/* Save Button reuse */}
            <SaveButton
              postId={post.id}
              initialSaved={isSaved}
              isSignedIn={!!userId}
              className="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-[#626262] hover:border-primary hover:text-primary hover:scale-105 transition-all relative cursor-pointer"
            />
          </div>
        </div>

        {/* Responses (Comments) Section */}
        <section className="mt-16 sm:mt-24 md:mt-32">
          <h3 className="font-headline text-lg sm:text-xl md:text-[22px] font-semibold tracking-tight mb-6 sm:mb-8 text-primary">
            Responses ({totalComments})
          </h3>

          {/* Author Bio Card box */}
          <div className="flex flex-col gap-6 sm:gap-8 mb-16 sm:mb-24 md:mb-32 py-6 sm:py-8 border-t border-b border-outline-variant/30 font-body">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <Link
                href={`/profile/${post.author?.username || ""}`}
                className="flex items-center gap-3 sm:gap-4 hover:opacity-85 transition-opacity min-w-0"
              >
                {post.author?.imageUrl ? (
                  <Image
                    src={post.author.imageUrl}
                    alt={cleanAuthorName}
                    width={48}
                    height={48}
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center text-sm font-bold shrink-0">
                    {(cleanAuthorName || "A")[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="font-headline text-lg sm:text-[20px] font-semibold text-primary">
                    Written by {cleanAuthorName}
                  </h4>
                  <div className="font-label text-xs sm:text-[13px] leading-normal text-secondary mt-0.5">
                    {authorFollowerCount.toLocaleString()}{" "}
                    {authorFollowerCount === 1 ? "follower" : "followers"}{" "}
                    <span className="mx-1">·</span>{" "}
                    {authorFollowingCount.toLocaleString()} following
                  </div>
                </div>
              </Link>
              {!isOwnPost && authorId && (
                <FollowButton
                  targetUserId={authorId}
                  initialIsFollowing={isFollowingAuthor}
                  isSignedIn={!!userId}
                  className="border border-primary text-primary font-label text-xs sm:text-[14px] font-medium leading-[1.2] tracking-[0.05em] px-4 sm:px-6 py-2 hover:bg-primary hover:text-on-primary transition-all duration-200 rounded-none cursor-pointer inline-flex items-center justify-center shrink-0"
                  followingClassName="border border-outline-variant bg-surface-container text-primary font-label text-xs sm:text-[14px] font-medium leading-[1.2] tracking-[0.05em] px-4 sm:px-6 py-2 hover:border-error hover:text-error transition-all duration-200 rounded-none cursor-pointer inline-flex items-center justify-center shrink-0"
                />
              )}
            </div>
            <p className="text-sm sm:text-base leading-[1.6] text-[#444748] leading-relaxed break-words">
              {cleanAuthorBio}
            </p>
          </div>

          {/* Comment submission form Client component */}
          <CommentForm postId={post.id} isSignedIn={!!userId} />

          {/* Comment Feed list */}
          <div className="space-y-6 sm:space-y-8 mt-8 sm:mt-10">
            {postComments.length > 0 ? (
              postComments.map((comment, index) => (
                <CommentItem
                  key={comment.id || index}
                  comment={comment}
                  postId={post.id}
                  isSignedIn={!!userId}
                  currentUserId={userId}
                />
              ))
            ) : (
              <p className="text-secondary font-body text-body-md italic">
                No responses yet. Be the first to share your thoughts!
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Recommended Posts Grid (Read Next) */}
      <section className="bg-surface-container-lowest py-16 sm:py-20 md:py-24 border-t border-outline-variant/30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16">
          <h3 className="font-headline text-2xl sm:text-3xl md:text-[32px] font-semibold leading-[1.3] mb-8 sm:mb-12 text-primary">
            Read Next
          </h3>
          {recommendedPosts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
              {recommendedPosts.map((rPost, idx) => {
                const rDateStr = rPost.publishedAt
                  ? new Date(rPost.publishedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                  : "Recently published";

                const category = rPost.tags?.[0] || "Essays";
                const rPostSaved = userId && savedPostIds.has(rPost.id);

                return (
                  <article key={rPost.id || idx} className="group cursor-pointer">
                    <div className="aspect-[16/10] sm:aspect-[4/3] w-full mb-4 sm:mb-6 overflow-hidden rounded-lg bg-surface-container relative">
                      <Link
                        href={`/posts/${rPost.slug || rPost.id}`}
                        className="absolute inset-0"
                      >
                        <Image
                          className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out grayscale group-hover:grayscale-0"
                          src={getCleanCoverImage(rPost.coverImage)}
                          alt={rPost.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 33vw"
                        />
                      </Link>
                      {/* Embedded Save button inside coverage card */}
                      <SaveButton
                        postId={rPost.id}
                        initialSaved={!!rPostSaved}
                        isSignedIn={!!userId}
                        className="absolute top-3 right-3 z-20 p-2 rounded-sm bg-surface/80 backdrop-blur-sm text-[#626262] hover:text-primary transition-colors duration-200 group/bookmark hover:scale-105 cursor-pointer"
                      />
                    </div>
                    <div>
                      <Link href={`/posts/${rPost.slug || rPost.id}`}>
                        <div>
                          <div className="flex items-center gap-3 mb-2.5 sm:mb-3">
                            <span className="font-label text-caption text-secondary uppercase tracking-wider bg-surface-variant px-2 py-1 rounded-sm">
                              {category}
                            </span>
                            <span className="font-label text-caption text-secondary">
                              {rDateStr}
                            </span>
                            {rPost.readTimeMinutes && (
                              <span className="font-label text-caption text-secondary ml-auto">
                                • {rPost.readTimeMinutes} min read
                              </span>
                            )}
                          </div>
                          <h3 className="font-headline text-lg sm:text-headline-sm text-primary mb-2 sm:mb-3 group-hover:text-secondary transition-colors line-clamp-2">
                            {rPost.title}
                          </h3>
                          <p className="font-body text-sm sm:text-body-md text-secondary line-clamp-3">
                            {rPost.excerpt}
                          </p>
                        </div>
                      </Link>
                      {rPost.author && (
                        <Link
                          href={`/profile/${rPost.author.username || ""}`}
                          className="flex items-center gap-2 mt-4 pt-2 border-t border-outline-variant/30 hover:opacity-80 transition-opacity w-fit"
                        >
                          {rPost.author.imageUrl ? (
                            <Image
                              src={rPost.author.imageUrl}
                              alt={rPost.author.username || ""}
                              width={24}
                              height={24}
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0">
                              {(rPost.author.firstName || rPost.author.username || "A")[0].toUpperCase()}
                            </div>
                          )}
                          <span className="font-label text-xs text-[#626262]">
                            {rPost.author.firstName
                              ? `${rPost.author.firstName} ${rPost.author.lastName || ""}`.trim()
                              : rPost.author.username || "Author"}
                          </span>
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-secondary font-body text-body-md italic">
              No recommended stories available right now. Check back soon!
            </p>
          )}
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
