"use client";

import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Image from "next/image";
import CommentLikeButton from "./CommentLikeButton";
import {
  addComment,
  editComment,
  deleteComment,
} from "../app/actions/comments";

interface CommentAuthor {
  id?: string | null;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
}

interface ReplyItem {
  id: string;
  authorId?: string | null;
  content: string;
  createdAt: Date | string | null;
  isEdited?: boolean;
  deletedAt?: Date | string | null;
  likeCount: number;
  isLiked?: boolean;
  isAuthor?: boolean;
  author?: CommentAuthor | null;
}

interface CommentData {
  id: string;
  authorId?: string | null;
  content: string;
  createdAt: Date | string | null;
  isEdited?: boolean;
  deletedAt?: Date | string | null;
  likeCount: number;
  isLiked?: boolean;
  author?: CommentAuthor | null;
  replies?: ReplyItem[];
}

interface CommentItemProps {
  comment: CommentData;
  postId: string;
  isSignedIn: boolean;
  currentUserId?: string | null;
}

interface ReplyItemViewProps {
  reply: ReplyItem;
  postId: string;
  isSignedIn: boolean;
  currentUserId?: string | null;
  onReplyTo: (username?: string | null) => void;
}

function ReplyItemView({
  reply,
  postId,
  isSignedIn,
  currentUserId,
  onReplyTo,
}: ReplyItemViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(reply.content);
  const [content, setContent] = useState(reply.content);
  const [isEdited, setIsEdited] = useState(reply.isEdited);
  const [isDeleted, setIsDeleted] = useState(Boolean(reply.deletedAt));
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const isOwner = Boolean(
    currentUserId &&
      (reply.authorId === currentUserId || reply.author?.id === currentUserId)
  );

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editText.trim() || loading) return;

    setLoading(true);
    try {
      await editComment(reply.id, editText);
      setContent(editText.trim());
      setIsEdited(true);
      setIsEditing(false);
      router.refresh();
    } catch (err) {
      console.error("Failed to edit reply:", err);
      alert("Failed to edit reply");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this reply?")) {
      return;
    }
    setLoading(true);
    try {
      await deleteComment(reply.id);
      setIsDeleted(true);
      router.refresh();
    } catch (err) {
      console.error("Failed to delete reply:", err);
      alert("Failed to delete reply");
    } finally {
      setLoading(false);
    }
  };

  if (isDeleted) {
    return null;
  }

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
    <div className="flex gap-3">
      {reply.author?.imageUrl ? (
        <Image
          className="w-8 h-8 rounded-full object-cover shrink-0 border border-outline-variant/30"
          src={reply.author.imageUrl}
          alt={replierName}
          width={32}
          height={32}
        />
      ) : (
        <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0 text-primary">
          {replierName[0].toUpperCase()}
        </div>
      )}
      <div className="flex-1">
        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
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
          {isEdited && (
            <span className="font-label text-[11px] leading-[1.4] text-secondary/70 italic">
              (edited)
            </span>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="my-2">
            <textarea
              autoFocus
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-md p-2 font-body text-[15px] leading-[1.6] text-on-surface focus:ring-1 focus:ring-primary outline-none resize-y min-h-[60px]"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              disabled={loading}
            />
            <div className="flex justify-end gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditText(content);
                }}
                disabled={loading}
                className="font-label text-xs uppercase tracking-wider px-2.5 py-1 border border-outline-variant rounded text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !editText.trim()}
                className="bg-primary text-on-primary font-label text-xs uppercase tracking-wider px-3 py-1 rounded hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        ) : (
          <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
            {content}
          </p>
        )}

        <div className="flex items-center gap-3 text-secondary">
          <CommentLikeButton
            commentId={reply.id}
            initialLiked={reply.isLiked || false}
            initialLikeCount={reply.likeCount || 0}
            isSignedIn={isSignedIn}
          />
          <button
            onClick={() => onReplyTo(reply.author?.username)}
            className="hover:text-primary font-label text-xs cursor-pointer transition-colors"
          >
            Reply
          </button>
          {isOwner && !isEditing && (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="hover:text-primary font-label text-xs cursor-pointer transition-colors"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="hover:text-rose-600 font-label text-xs cursor-pointer transition-colors disabled:opacity-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CommentItem({
  comment,
  postId,
  isSignedIn,
  currentUserId,
}: CommentItemProps) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [commentContent, setCommentContent] = useState(comment.content);
  const [isEdited, setIsEdited] = useState(comment.isEdited);
  const [isDeleted, setIsDeleted] = useState(Boolean(comment.deletedAt));
  const [loading, setLoading] = useState(false);
  const clerk = useClerk();
  const router = useRouter();

  const isOwner = Boolean(
    currentUserId &&
      (comment.authorId === currentUserId ||
        comment.author?.id === currentUserId)
  );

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

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editText.trim() || loading) return;

    setLoading(true);
    try {
      await editComment(comment.id, editText);
      setCommentContent(editText.trim());
      setIsEdited(true);
      setIsEditing(false);
      router.refresh();
    } catch (err) {
      console.error("Failed to edit comment:", err);
      alert("Failed to edit comment");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!window.confirm("Are you sure you want to delete this comment?")) {
      return;
    }
    setLoading(true);
    try {
      await deleteComment(comment.id);
      setIsDeleted(true);
      router.refresh();
    } catch (err) {
      console.error("Failed to delete comment:", err);
      alert("Failed to delete comment");
    } finally {
      setLoading(false);
    }
  };

  // If top-level comment is deleted and has no replies, remove from DOM
  const hasReplies = comment.replies && comment.replies.length > 0;
  if (isDeleted && !hasReplies) {
    return null;
  }

  const commentDate = comment.createdAt
    ? new Date(comment.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
      })
    : "Just now";

  const commenterName = isDeleted
    ? "Deleted User"
    : comment.author?.firstName && comment.author?.lastName
    ? `${comment.author.firstName} ${comment.author.lastName}`
    : comment.author?.firstName ||
      comment.author?.username ||
      "Anonymous";

  return (
    <div className="flex gap-4">
      {/* Avatar */}
      {!isDeleted && comment.author?.imageUrl ? (
        <Image
          className="w-10 h-10 rounded-full object-cover shrink-0"
          src={comment.author.imageUrl}
          alt={commenterName}
          width={40}
          height={40}
        />
      ) : (
        <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-xs font-bold shrink-0 text-primary">
          {isDeleted ? "?" : commenterName[0].toUpperCase()}
        </div>
      )}

      {/* Main Comment Content */}
      <div className="flex-1">
        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
          <span className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
            {commenterName}
          </span>
          <span className="font-label text-[13px] leading-[1.4] text-secondary">
            {commentDate}
          </span>
          {!isDeleted && isEdited && (
            <span className="font-label text-[11px] leading-[1.4] text-secondary/70 italic">
              (edited)
            </span>
          )}
        </div>

        {isDeleted ? (
          <p className="font-body text-[16px] leading-[1.6] text-secondary/60 italic mb-2">
            [This comment has been deleted]
          </p>
        ) : isEditing ? (
          <form onSubmit={handleSaveEdit} className="my-2">
            <textarea
              autoFocus
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-md p-2 font-body text-[15px] leading-[1.6] text-on-surface focus:ring-1 focus:ring-primary outline-none resize-y min-h-[70px]"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              disabled={loading}
            />
            <div className="flex justify-end gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditText(commentContent);
                }}
                disabled={loading}
                className="font-label text-xs uppercase tracking-wider px-3 py-1.5 border border-outline-variant rounded text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !editText.trim()}
                className="bg-primary text-on-primary font-label text-xs uppercase tracking-wider px-4 py-1.5 rounded hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        ) : (
          <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
            {commentContent}
          </p>
        )}

        {/* Comment Action Bar */}
        {!isDeleted && (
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
            {isOwner && !isEditing && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="hover:text-primary font-label text-xs cursor-pointer transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={handleDeleteComment}
                  disabled={loading}
                  className="hover:text-rose-600 font-label text-xs cursor-pointer transition-colors disabled:opacity-50"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        )}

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
            {comment.replies.map((reply, rIdx) => (
              <ReplyItemView
                key={reply.id || rIdx}
                reply={reply}
                postId={postId}
                isSignedIn={isSignedIn}
                currentUserId={currentUserId}
                onReplyTo={handleOpenReply}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
