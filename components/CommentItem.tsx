"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import CommentLikeButton from "./CommentLikeButton";
import { addComment } from "../app/actions/comments";

interface CommentAuthor {
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
}

interface ReplyItem {
  id: string;
  content: string;
  createdAt: Date | string | null;
  likeCount: number;
  isLiked?: boolean;
  isAuthor?: boolean;
  author?: CommentAuthor | null;
}

interface CommentData {
  id: string;
  content: string;
  createdAt: Date | string | null;
  likeCount: number;
  isLiked?: boolean;
  author?: CommentAuthor | null;
  replies?: ReplyItem[];
}

interface CommentItemProps {
  comment: CommentData;
  postId: string;
  isSignedIn: boolean;
}

export default function CommentItem({
  comment,
  postId,
  isSignedIn,
}: CommentItemProps) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();
  const router = useRouter();

  const handleOpenReply = (mentionUsername?: string | null) => {
    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }
    if (mentionUsername && !replyText) {
      setReplyText(`@${mentionUsername} `);
    }
    setIsReplying(true);
  };

  const handleCancelReply = () => {
    setIsReplying(false);
    setReplyText("");
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }

    if (!replyText.trim() || loading) return;

    setLoading(true);
    try {
      await addComment(postId, replyText, comment.id);
      setReplyText("");
      setIsReplying(false);
      router.refresh();
    } catch (error) {
      console.error("Failed to post reply:", error);
    } finally {
      setLoading(false);
    }
  };

  const commentDate = comment.createdAt
    ? new Date(comment.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      })
    : "Just now";

  const commenterName =
    comment.author?.firstName && comment.author?.lastName
      ? `${comment.author.firstName} ${comment.author.lastName}`
      : comment.author?.firstName ||
        comment.author?.username ||
        "Anonymous";

  return (
    <div className="flex gap-4">
      {/* Avatar */}
      {comment.author?.imageUrl ? (
        <img
          className="w-10 h-10 rounded-full object-cover shrink-0"
          src={comment.author.imageUrl}
          alt={commenterName}
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-xs font-bold shrink-0 text-primary">
          {commenterName[0].toUpperCase()}
        </div>
      )}

      {/* Main Comment Content */}
      <div className="flex-1">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
            {commenterName}
          </span>
          <span className="font-label text-[13px] leading-[1.4] text-secondary">
            {commentDate}
          </span>
        </div>

        <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
          {comment.content}
        </p>

        {/* Comment Action Bar */}
        <div className="flex items-center gap-4 text-[#626262]">
          <CommentLikeButton
            commentId={comment.id}
            initialLiked={comment.isLiked || false}
            initialLikeCount={comment.likeCount || 0}
            isSignedIn={isSignedIn}
          />
          <button
            onClick={() => handleOpenReply(comment.author?.username)}
            className="hover:text-primary font-label text-xs cursor-pointer transition-colors"
          >
            Reply
          </button>
        </div>

        {/* Inline Reply Form */}
        {isReplying && (
          <form
            onSubmit={handleSubmitReply}
            className="mt-4 p-3 bg-surface-container-lowest border border-outline-variant/30 rounded-lg animate-in fade-in duration-150"
          >
            <textarea
              autoFocus
              className="w-full bg-transparent border-none focus:ring-0 resize-none font-body text-[15px] leading-[1.6] text-on-surface p-0 placeholder:text-on-surface-variant/50 outline-none min-h-[60px]"
              placeholder={`Reply to ${commenterName}...`}
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={handleCancelReply}
                disabled={loading}
                className="font-label text-xs uppercase tracking-wider px-3 py-1.5 border border-outline-variant rounded text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !replyText.trim()}
                className="bg-primary text-on-primary font-label text-xs uppercase tracking-wider px-4 py-1.5 rounded hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Posting..." : "Reply"}
              </button>
            </div>
          </form>
        )}

        {/* Threaded Nested Replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="space-y-6 mt-6 pl-4 border-l border-outline-variant/30">
            {comment.replies.map((reply, rIdx) => {
              const replyDate = reply.createdAt
                ? new Date(reply.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "numeric",
                  })
                : "Just now";

              const replierName =
                reply.author?.firstName && reply.author?.lastName
                  ? `${reply.author.firstName} ${reply.author.lastName}`
                  : reply.author?.firstName ||
                    reply.author?.username ||
                    "Anonymous";

              return (
                <div key={reply.id || rIdx} className="flex gap-3">
                  {reply.author?.imageUrl ? (
                    <img
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-outline-variant/30"
                      src={reply.author.imageUrl}
                      alt={replierName}
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0 text-primary">
                      {replierName[0].toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
                        {replierName}
                      </span>
                      {reply.isAuthor && (
                        <span className="bg-surface-container-highest text-primary text-[9px] uppercase px-1 rounded-sm tracking-wider font-semibold">
                          Author
                        </span>
                      )}
                      <span className="font-label text-[13px] leading-[1.4] text-secondary">
                        {replyDate}
                      </span>
                    </div>
                    <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
                      {reply.content}
                    </p>
                    <div className="flex items-center gap-3 text-secondary">
                      <CommentLikeButton
                        commentId={reply.id}
                        initialLiked={reply.isLiked || false}
                        initialLikeCount={reply.likeCount || 0}
                        isSignedIn={isSignedIn}
                      />
                      <button
                        onClick={() =>
                          handleOpenReply(reply.author?.username)
                        }
                        className="hover:text-primary font-label text-xs cursor-pointer transition-colors"
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
