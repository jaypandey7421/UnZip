"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { toggleLikeComment } from "../app/actions/comments";

interface CommentLikeButtonProps {
  commentId: string;
  initialLiked?: boolean;
  initialLikeCount?: number;
  isSignedIn?: boolean;
  iconSize?: number;
  className?: string;
}

export default function CommentLikeButton({
  commentId,
  initialLiked = false,
  initialLikeCount = 0,
  isSignedIn = false,
  iconSize = 16,
  className,
}: CommentLikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }

    const prevLiked = liked;
    const prevCount = likeCount;

    // Optimistic UI update
    const nextLiked = !liked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setLiked(nextLiked);
    setLikeCount(nextCount);

    // If fallback mock comment, no server request needed
    const isValidUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        commentId
      );
    if (!isValidUuid) {
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      const res = await toggleLikeComment(commentId);
      setLiked(res.liked);
      setLikeCount(res.likeCount);
    } catch (err) {
      console.error("Failed to toggle comment like:", err);
      // Revert optimistic state
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggleLike}
      disabled={loading}
      className={
        className ||
        "flex items-center gap-[4px] hover:text-primary text-xs font-label cursor-pointer select-none transition-colors"
      }
      title={liked ? "Unlike comment" : "Like comment"}
      aria-label={liked ? "Unlike comment" : "Like comment"}
    >
      <span
        className={`material-symbols-outlined transition-transform duration-200 active:scale-75 ${liked ? "text-rose-600" : ""
          }`}
        style={{
          fontSize: `${iconSize}px`,
          fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0",
        }}
      >
        favorite
      </span>{" "}
      <span className={liked ? " font-medium" : ""}>
        {likeCount.toLocaleString()}
      </span>
    </button>
  );
}
