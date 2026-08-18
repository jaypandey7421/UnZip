"use client";

import { deletePost } from "../app/actions/deletePost";
import Link from "next/link";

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

interface DraftsTabProps {
  draftPosts: Post[];
}

export default function DraftsTab({ draftPosts }: DraftsTabProps) {
  const handleDelete = async (postId: string) => {
    if (!confirm("Are you sure you want to delete this draft?")) {
      return;
    }
    try {
      await deletePost(postId);
    } catch (err) {
      console.error(err);
      alert("Failed to delete the post.");
    }
  };

  const getRelativeTimeStr = (dateInput: Date | string) => {
    const date = new Date(dateInput);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffHours < 48) return "Yesterday";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <section className="flex flex-col gap-10">
      {draftPosts.length > 0 ? (
        <div className="flex flex-col gap-6 sm:gap-8">
          {draftPosts.map((post) => {
            return (
              <div
                key={post.id}
                className="group border-b border-outline-variant/30 pb-6 sm:pb-8"
              >
                <div className="flex justify-between items-start gap-4 mb-2">
                  <h3 className="font-headline text-lg sm:text-[22px] md:text-[24px] font-semibold text-primary/80 line-clamp-2">
                    {post.title || "Untitled Draft"}
                  </h3>
                  <div className="flex items-center gap-3 shrink-0">
                    <Link
                      href={`/new-story?draftId=${post.id}`}
                      className="text-secondary hover:text-primary transition-colors cursor-pointer p-1.5 rounded-full hover:bg-surface-container"
                      title="Edit Draft"
                      aria-label="Edit Draft"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        edit
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      className="text-secondary hover:text-error transition-colors cursor-pointer p-1.5 rounded-full hover:bg-surface-container"
                      title="Delete Draft"
                      aria-label="Delete Draft"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-4 sm:gap-6 font-label text-[11px] sm:text-[12px] text-secondary uppercase tracking-widest">
                  <span>Last edited: {getRelativeTimeStr(post.updatedAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-surface-container-lowest border border-outline-variant/30 rounded-lg">
          <p className="text-secondary font-body text-body-md italic">
            No draft essays found.
          </p>
        </div>
      )}
    </section>
  );
}
