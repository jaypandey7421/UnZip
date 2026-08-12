"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { toggleSavePost } from "../app/actions/posts";

interface SaveButtonProps {
  postId: string;
  initialSaved: boolean;
  isSignedIn: boolean;
  className?: string;
}

export default function SaveButton({
  postId,
  initialSaved,
  isSignedIn,
  className,
}: SaveButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent card link navigation click event

    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }

    const nextSaved = !saved;
    setSaved(nextSaved);

    // If it's a fallback post (not a UUID), just keep the client-side toggle state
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
      const res = await toggleSavePost(postId);
      setSaved(res.saved);
    } catch (err) {
      console.error("Failed to toggle save state:", err);
      setSaved(saved); // Revert state on database failure
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={
        className ||
        "absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-surface/85 backdrop-blur-xs flex items-center justify-center border border-outline-variant/30 hover:bg-surface hover:scale-105 transition-all shadow-xs group/btn cursor-pointer"
      }
      title={saved ? "Remove from reading list" : "Add to reading list"}
      aria-label={saved ? "Remove from reading list" : "Add to reading list"}
    >
      <span
        className={`material-symbols-outlined text-sm transition-colors ${saved ? "text-primary font-bold" : "text-secondary hover:text-primary"
          }`}
        style={{ fontVariationSettings: saved ? "'FILL' 1" : "'FILL' 0" }}
      >
        bookmark
      </span>
    </button>
  );
}
