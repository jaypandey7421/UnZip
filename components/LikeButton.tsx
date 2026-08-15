"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { toggleLikePost } from "../app/actions/posts";

interface LikeButtonProps {
  postId: string;
  initialLiked: boolean;
  initialLikeCount: number;
  isSignedIn: boolean;
  className?: string;
}

export default function LikeButton({
  postId,
  initialLiked = false,
  initialLikeCount = 0,
  isSignedIn = false,
  className,
}: LikeButtonProps) {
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

    // Optimistic UI updates
    const nextLiked = !liked;
    const nextCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setLiked(nextLiked);
    setLikeCount(nextCount);

    // Fallback mock post check (no database UUID)
    const isValidUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        postId
      );
    if (!isValidUuid) {
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      const res = await toggleLikePost(postId);
      setLiked(res.liked);
      setLikeCount(res.likeCount);
    } catch (err) {
      console.error("Failed to toggle post like:", err);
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
        "flex items-center gap-2 text-[#626262] hover:text-primary transition-colors cursor-pointer group select-none"
      }
      title={liked ? "Unlike this story" : "Like this story"}
      aria-label={liked ? "Unlike post" : "Like post"}
    >
      <span
        className={`material-symbols-outlined text-[24px] transition-transform duration-200 group-hover:scale-110 active:scale-90 ${liked ? "text-rose-600 scale-105" : "group-hover:text-primary"
          }`}
        style={{
          fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0",
        }}
      >
        favorite
      </span>
      <span
        className={`font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] transition-colors ${liked ? " font-semibold" : ""
          }`}
      >
        {likeCount.toLocaleString()}
      </span>
    </button>
  );
}
