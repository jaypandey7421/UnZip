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
    <section className="flex flex-col gap-12">
      {draftPosts.length > 0 ? (
        <div className="flex flex-col gap-8">
          {draftPosts.map((post) => {
            return (
              <div
                key={post.id}
                className="group border-b border-outline-variant/30 pb-8"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-headline text-[24px] font-semibold text-primary/70">
                    {post.title}
                  </h3>
                  <div className="flex gap-4">
                    <Link
                      href={`/new-story?draftId=${post.id}`}
                      className="text-secondary hover:text-primary transition-colors cursor-pointer"
                      title="Edit Draft"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        edit
                      </span>
                    </Link>
                    <button
                      onClick={() => handleDelete(post.id)}
                      className="text-secondary hover:text-error transition-colors cursor-pointer"
                      title="Delete Draft"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-6 font-label text-[12px] text-secondary uppercase tracking-widest">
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
