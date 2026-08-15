"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { toggleFollowUser } from "../app/actions/follow";

interface FollowButtonProps {
  targetUserId: string;
  initialIsFollowing?: boolean;
  isSignedIn?: boolean;
  className?: string;
  followingClassName?: string;
  onToggle?: (isFollowing: boolean) => void;
  showHoverUnfollow?: boolean;
}

export default function FollowButton({
  targetUserId,
  initialIsFollowing = false,
  isSignedIn = false,
  className,
  followingClassName,
  onToggle,
  showHoverUnfollow = true,
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isHovered, setIsHovered] = useState(false);
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }

    const previousState = isFollowing;
    const nextState = !isFollowing;

    // Optimistic UI update
    setIsFollowing(nextState);
    if (onToggle) {
      onToggle(nextState);
    }

    if (loading) return;
    setLoading(true);

    try {
      const res = await toggleFollowUser(targetUserId);
      setIsFollowing(res.following);
      if (onToggle && res.following !== nextState) {
        onToggle(res.following);
      }
    } catch (err) {
      console.error("Failed to toggle follow status:", err);
      // Revert on error
      setIsFollowing(previousState);
      if (onToggle) {
        onToggle(previousState);
      }
    } finally {
      setLoading(false);
    }
  };

  const defaultFollowClasses =
    "bg-primary text-on-primary font-label text-xs px-5 py-2 rounded-DEFAULT hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center justify-center";

  const defaultFollowingClasses =
    "border border-outline-variant text-primary font-label text-xs px-5 py-2 rounded-DEFAULT hover:border-error hover:text-error transition-colors cursor-pointer inline-flex items-center justify-center bg-transparent";

  const getButtonText = () => {
    if (loading) return isFollowing ? "Updating..." : "Following...";
    if (isFollowing) {
      if (showHoverUnfollow && isHovered) {
        return "Unfollow";
      }
      return "Following";
    }
    return "Follow";
  };

  return (
    <button
      onClick={handleToggle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      disabled={loading}
      className={
        isFollowing
          ? followingClassName || defaultFollowingClasses
          : className || defaultFollowClasses
      }
      title={isFollowing ? "Click to unfollow" : "Click to follow"}
      aria-label={isFollowing ? "Unfollow user" : "Follow user"}
    >
      {getButtonText()}
    </button>
  );
}
