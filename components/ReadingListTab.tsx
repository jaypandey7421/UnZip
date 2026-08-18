"use client";

import Link from "next/link";
import { toggleSavePost } from "../app/actions/posts";

export interface Post {
  id: string;
  title: string;
  slug: string | null;
  excerpt: string;
  coverImage: string | null;
  status: "draft" | "published";
  updatedAt: Date | string;
  contentHtml: string | null;
  author?: {
    firstName: string | null;
    lastName: string | null;
    username: string;
  } | null;
}

interface ReadingListTabProps {
  activeBookmarks: Post[];
}

export default function ReadingListTab({ activeBookmarks }: ReadingListTabProps) {
  const getCleanCoverImage = (url: string | null) => {
    if (!url) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    if (url.includes("proton.me")) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    return url;
  };

  const handleRemoveBookmark = async (postId: string) => {
    // If it's a fallback bookmark, just alert or filter client side for demo
    if (postId.startsWith("bookmark-elena")) {
      alert("Demo bookmark removed.");
      return;
    }
    try {
      await toggleSavePost(postId);
    } catch (err) {
      console.error(err);
      alert("Failed to remove article from reading list.");
    }
  };

  return (
    <section className="flex flex-col gap-10">
      {activeBookmarks.length > 0 ? (
        <div className="flex flex-col gap-6 sm:gap-8">
          {activeBookmarks.map((post) => {
            const authorName =
              post.author?.firstName && post.author?.lastName
                ? `${post.author.firstName} ${post.author.lastName}`
                : post.author?.firstName ||
                  post.author?.username ||
                  "Robert Bringhurst";

            return (
              <div
                key={post.id}
                className="group border-b border-outline-variant/30 pb-6 sm:pb-8 flex flex-row justify-between items-start gap-4 sm:gap-6"
              >
                <div className="flex flex-col flex-grow min-w-0">
                  <Link href={`/posts/${post.slug || post.id}`}>
                    <h3 className="font-headline text-lg sm:text-[22px] md:text-[24px] font-semibold text-primary group-hover:text-primary/70 transition-colors cursor-pointer mb-2 line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="font-body text-sm sm:text-base leading-[1.6] text-secondary mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-3">
                    {post.excerpt}
                  </p>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div className="flex items-center gap-4 sm:gap-6 font-label text-[11px] sm:text-[12px] text-secondary uppercase tracking-widest">
                      <span>By {authorName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBookmark(post.id)}
                      className="text-secondary hover:text-error transition-colors text-xs sm:text-[13px] uppercase tracking-widest font-label cursor-pointer py-1"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container relative rounded-sm">
                  <Link href={`/posts/${post.slug || post.id}`} className="absolute inset-0">
                    <img
                      src={getCleanCoverImage(post.coverImage)}
                      alt={post.title}
                      className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-102 transition-transform duration-400"
                    />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-surface-container-lowest border border-outline-variant/30 rounded-lg">
          <p className="text-secondary font-body text-body-md italic">
            Your reading list is empty. Add posts using the bookmark icon!
          </p>
        </div>
      )}
    </section>
  );
}
