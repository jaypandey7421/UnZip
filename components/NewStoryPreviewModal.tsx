"use client";

import { useUser } from "@clerk/nextjs";
import Image from "next/image";

interface NewStoryPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  coverImage?: string | null;
  contentHtml: string;
  tags: string[];
  excerpt?: string;
  onPublish: () => void;
  isPublishing: boolean;
}

export default function NewStoryPreviewModal({
  isOpen,
  onClose,
  title,
  coverImage,
  contentHtml,
  tags,
  excerpt,
  onPublish,
  isPublishing,
}: NewStoryPreviewModalProps) {
  const { user } = useUser();

  if (!isOpen) return null;

  const authorName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.username ||
    "Author";

  const authorAvatar =
    user?.imageUrl ||
    "/img/fallbackImage.jpg";

  const words = contentHtml.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  const readTime = Math.max(1, Math.ceil(words / 200));
  const currentDate = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex justify-center p-2 sm:p-6 md:p-10 animate-fade-in">
      <div className="bg-surface text-on-surface w-full max-w-[900px] rounded-md shadow-2xl border border-outline-variant flex flex-col max-h-[92vh] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/60 bg-surface-container-lowest">
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary font-label text-xs uppercase tracking-widest px-2 py-0.5 rounded">
              Reader Preview
            </span>
            <span className="text-xs text-secondary hidden sm:inline">
              This is how your published story will appear to readers
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onPublish}
              disabled={isPublishing}
              className="bg-primary text-on-primary font-label text-label-md px-5 py-2 rounded-sm hover:bg-surface-tint transition-colors cursor-pointer disabled:opacity-50"
            >
              {isPublishing ? "Publishing..." : "Publish Now"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container text-secondary hover:text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Modal Body - Reader Canvas */}
        <div className="overflow-y-auto px-6 sm:px-12 md:px-16 py-10 flex flex-col items-center">
          <article className="w-full max-w-[720px]">
            {/* Tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-label text-[11px] uppercase tracking-widest text-secondary bg-surface-container px-2.5 py-1 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Title */}
            <h1 className="font-display text-[36px] sm:text-[48px] md:text-[56px] font-bold text-primary leading-[1.15] tracking-tight mb-6">
              {title || "Untitled Story"}
            </h1>

            {/* Excerpt if present */}
            {excerpt && (
              <p className="font-body text-[19px] sm:text-[21px] text-secondary leading-[1.6] mb-8 italic">
                {excerpt}
              </p>
            )}

            {/* Author Meta */}
            <div className="flex items-center gap-4 py-4 border-y border-outline-variant/40 mb-10">
              <Image
                src={authorAvatar}
                alt={authorName}
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover border border-outline-variant/40"
              />
              <div className="flex flex-col">
                <span className="font-headline font-semibold text-sm text-primary">
                  {authorName}
                </span>
                <span className="font-label text-xs text-secondary">
                  {currentDate} • {readTime} min read
                </span>
              </div>
            </div>

            {/* Cover Image */}
            {coverImage && (
              <div className="w-full aspect-[16/9] rounded-sm overflow-hidden mb-12 border border-outline-variant/30 relative">
                <Image
                  src={coverImage}
                  alt={title || "Cover image"}
                  fill
                  unoptimized={coverImage.startsWith("blob:") || coverImage.startsWith("data:")}
                  sizes="720px"
                  className="object-cover"
                />
              </div>
            )}

            {/* Rendered HTML Content */}
            <div
              className="prose-content font-body text-[18px] leading-[1.8] text-primary space-y-6"
              dangerouslySetInnerHTML={{
                __html: contentHtml || "<p class='italic text-secondary'>No content yet.</p>",
              }}
            />
          </article>
        </div>
      </div>
    </div>
  );
}
