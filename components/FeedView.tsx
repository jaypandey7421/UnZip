"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useClerk } from "@clerk/nextjs";
import SaveButton from "./SaveButton";

interface PostAuthor {
  id?: string | null;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
}

export interface FeedPost {
  id: string;
  slug?: string | null;
  title: string;
  excerpt?: string | null;
  coverImage?: string | null;
  publishedAt: Date | string | null;
  tags?: string[] | { name: string }[] | null;
  category?: string | null;
  readTimeMinutes?: number | null;
  author?: PostAuthor | null;
}

interface FeedViewProps {
  forYouPosts: FeedPost[];
  quietFeedPosts: FeedPost[];
  savedPostIds: string[];
  isSignedIn: boolean;
  hasFollowing: boolean;
  defaultTab?: "for-you" | "quiet-feed";
}

export default function FeedView({
  forYouPosts,
  quietFeedPosts,
  savedPostIds,
  isSignedIn,
  hasFollowing,
  defaultTab,
}: FeedViewProps) {
  const [activeTab, setActiveTab] = useState<"for-you" | "quiet-feed">(
    defaultTab || (isSignedIn && forYouPosts.length > 0 ? "for-you" : "quiet-feed")
  );
  const clerk = useClerk();

  const savedSet = new Set(savedPostIds);

  const getCleanCoverImage = (url?: string | null) => {
    if (!url || url.includes("proton.me")) {
      return "/img/fallbackImage.jpg";
    }
    return url;
  };

  const currentPosts = activeTab === "for-you" ? forYouPosts : quietFeedPosts;

  return (
    <div>
      {/* Tab Navigation */}
      <div className="flex items-center gap-8 mb-8 border-b border-outline-variant/40">
        <button
          onClick={() => setActiveTab("for-you")}
          className={`font-display text-[18px] md:text-[20px] pb-3 transition-all duration-200 cursor-pointer relative ${activeTab === "for-you"
            ? "text-primary font-bold border-b-2 border-primary -mb-[1px]"
            : "text-secondary hover:text-primary font-medium"
            }`}
        >
          For You
        </button>
        <button
          onClick={() => setActiveTab("quiet-feed")}
          className={`font-display text-[18px] md:text-[20px] pb-3 transition-all duration-200 cursor-pointer relative ${activeTab === "quiet-feed"
            ? "text-primary font-bold border-b-2 border-primary -mb-[1px]"
            : "text-secondary hover:text-primary font-medium"
            }`}
        >
          The Quiet Feed
        </button>
      </div>

      {/* Feed Content */}
      <div className="space-y-8">
        {activeTab === "for-you" && !isSignedIn && (
          <div className="p-8 border border-outline-variant/30 rounded-xl bg-surface-container-lowest text-center my-6">
            <span className="material-symbols-outlined text-[36px] text-secondary mb-3 block">
              person_add
            </span>
            <h3 className="font-headline text-[20px] font-semibold text-primary mb-2">
              Stories from writers you follow
            </h3>
            <p className="font-body text-[15px] leading-[1.6] text-secondary max-w-md mx-auto mb-6">
              Sign in to see articles tailored to your intellectual network and follow
              your favorite authors.
            </p>
            <button
              onClick={() => clerk.openSignIn()}
              className="bg-primary text-on-primary font-label text-xs uppercase tracking-wider px-6 py-2.5 rounded hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center gap-2"
            >
              Sign In
            </button>
          </div>
        )}

        {activeTab === "for-you" && isSignedIn && !hasFollowing && forYouPosts.length === 0 && (
          <div className="p-8 border border-outline-variant/30 rounded-xl bg-surface-container-lowest text-center my-6">
            <span className="material-symbols-outlined text-[36px] text-secondary mb-3 block">
              explore
            </span>
            <h3 className="font-headline text-[20px] font-semibold text-primary mb-2">
              Build your quiet network
            </h3>
            <p className="font-body text-[15px] leading-[1.6] text-secondary max-w-md mx-auto mb-6">
              You aren&apos;t following any authors yet. Follow authors from the sidebar to curate your personal feed, or browse the newest essays on The Quiet Feed.
            </p>
            <button
              onClick={() => setActiveTab("quiet-feed")}
              className="border border-primary text-primary font-label text-xs uppercase tracking-wider px-6 py-2.5 rounded hover:bg-primary hover:text-on-primary transition-all cursor-pointer"
            >
              Explore The Quiet Feed
            </button>
          </div>
        )}

        {activeTab === "for-you" && isSignedIn && hasFollowing && forYouPosts.length === 0 && (
          <div className="p-8 border border-outline-variant/30 rounded-xl bg-surface-container-lowest text-center my-6">
            <h3 className="font-headline text-[20px] font-semibold text-primary mb-2">
              No recent stories from followed authors
            </h3>
            <p className="font-body text-[15px] leading-[1.6] text-secondary max-w-md mx-auto mb-6">
              Authors you follow haven&apos;t published recently. Discover more work in The Quiet Feed.
            </p>
            <button
              onClick={() => setActiveTab("quiet-feed")}
              className="border border-primary text-primary font-label text-xs uppercase tracking-wider px-6 py-2.5 rounded hover:bg-primary hover:text-on-primary transition-all cursor-pointer"
            >
              Go to The Quiet Feed
            </button>
          </div>
        )}

        {currentPosts.map((post, idx) => {
          const dateStr = post.publishedAt
            ? new Date(post.publishedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
            : "Recent";

          const category =
            (Array.isArray(post.tags) && post.tags.length > 0
              ? typeof post.tags[0] === "string"
                ? post.tags[0]
                : (post.tags[0] as any)?.name
              : null) ||
            post.category ||
            "Essay";
          const authorName =
            post.author?.firstName && post.author?.lastName
              ? `${post.author.firstName} ${post.author.lastName}`
              : post.author?.firstName ||
              post.author?.username ||
              "Anonymous";

          return (
            <article
              key={post.id || idx}
              className="group flex flex-col sm:flex-row gap-6 p-4 bg-surface-container-lowest  border-b border-outline-variant/20 hover:border-outline-variant/60 transition-all duration-200"
            >
              {/* Thumbnail */}
              <div className="w-full sm:w-48 h-36 shrink-0 bg-surface-container overflow-hidden relative">
                <Link
                  href={`/posts/${post.slug || post.id}`}
                  className="block w-full h-full relative"
                >
                  <Image
                    className="object-cover group-hover:scale-105 transition-transform duration-500 grayscale group-hover:grayscale-0"
                    src={getCleanCoverImage(post.coverImage)}
                    alt={post.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 192px"
                  />
                </Link>
              </div>

              {/* Post Details */}
              <div className="flex flex-col flex-grow justify-between gap-2">
                <div>
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="font-label text-[11px] uppercase tracking-wider text-secondary bg-surface-container px-2 py-0.5 rounded">
                      {category}
                    </span>
                    <span className="font-label text-[12px] text-secondary">
                      {dateStr}
                    </span>
                    {post.readTimeMinutes && (
                      <span className="font-label text-[12px] text-secondary/70">
                        • {post.readTimeMinutes} min read
                      </span>
                    )}
                  </div>

                  <Link href={`/posts/${post.slug || post.id}`}>
                    <h3 className="font-headline text-[18px] md:text-[20px] font-bold text-primary group-hover:text-secondary transition-colors mb-1.5 leading-snug">
                      {post.title}
                    </h3>
                  </Link>

                  {post.excerpt && (
                    <p className="font-body text-[14px] leading-[1.6] text-on-surface-variant line-clamp-2">
                      {post.excerpt}
                    </p>
                  )}
                </div>

                {/* Author & Action Bar */}
                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20 mt-2">
                  {post.author ? (
                    <Link
                      href={`/profile/${post.author.username || ""}`}
                      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    >
                      {post.author.imageUrl ? (
                        <Image
                          className="w-6 h-6 rounded-full object-cover shrink-0 border border-outline-variant/30"
                          src={post.author.imageUrl}
                          alt={authorName}
                          width={24}
                          height={24}
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0 text-primary">
                          {authorName[0].toUpperCase()}
                        </div>
                      )}
                      <span className="font-label text-[12px] text-secondary hover:text-primary transition-colors">
                        {authorName}
                      </span>
                    </Link>
                  ) : (
                    <span className="font-label text-[12px] text-secondary">
                      Anonymous
                    </span>
                  )}

                  <SaveButton
                    postId={post.id}
                    initialSaved={savedSet.has(post.id)}
                    isSignedIn={isSignedIn}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-container transition-all cursor-pointer"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
