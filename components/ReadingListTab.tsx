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
    <section className="flex flex-col gap-12">
      {activeBookmarks.length > 0 ? (
        <div className="flex flex-col gap-8">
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
                className="group border-b border-outline-variant/30 pb-8 flex flex-row justify-between items-start gap-6"
              >
                <div className="flex flex-col flex-grow">
                  <Link href={`/posts/${post.slug || post.id}`}>
                    <h3 className="font-headline text-[24px] font-semibold text-primary group-hover:text-primary/70 transition-colors cursor-pointer mb-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="font-body text-[16px] leading-[1.6] text-secondary mb-4 line-clamp-3">
                    {post.excerpt}
                  </p>
                  <div className="flex justify-between items-end">
                    <div className="flex items-center gap-6 font-label text-[12px] text-secondary uppercase tracking-widest">
                      <span>By {authorName}</span>
                    </div>
                    <button
                      onClick={() => handleRemoveBookmark(post.id)}
                      className="text-secondary hover:text-error transition-colors text-[14px] uppercase tracking-widest font-label cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="w-32 h-32 md:w-40 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container relative">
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
