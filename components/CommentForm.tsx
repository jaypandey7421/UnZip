"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { addComment } from "../app/actions/comments";

interface CommentFormProps {
  postId: string;
  isSignedIn: boolean;
}

export default function CommentForm({ postId, isSignedIn }: CommentFormProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }

    if (!content.trim() || loading) return;

    setLoading(true);
    try {
      await addComment(postId, content);
      setContent("");
      router.refresh();
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-8 p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-lg"
    >
      <textarea
        className="w-full bg-transparent border-none focus:ring-0 resize-none font-body text-[16px] leading-[1.6] text-on-surface p-0 placeholder:text-on-surface-variant/50 outline-none"
        placeholder="Join the conversation..."
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <div className="flex justify-end mt-4">
        <button
          type="submit"
          disabled={loading || !content.trim()}
          className="bg-primary text-on-primary font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] px-6 py-2 rounded-DEFAULT hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Posting..." : "Comment"}
        </button>
      </div>
    </form>
  );
}
