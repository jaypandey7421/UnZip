"use client";

import { useState } from "react";
import ArticlesTab from "./ArticlesTab";
import DraftsTab from "./DraftsTab";
import ReadingListTab from "./ReadingListTab";
import { updateProfile } from "../app/actions/profile";
import FollowButton from "./FollowButton";
import { Pencil } from "lucide-react";

interface Post {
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

interface UserProfile {
  id: string;
  username: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  bio: string | null;
}

interface ProfileClientProps {
  user: UserProfile;
  isOwner: boolean;
  publishedPosts: Post[];
  draftPosts: Post[];
  readingListPosts: Post[];
  isFollowing?: boolean;
  followerCount?: number;
  followingCount?: number;
  isSignedIn?: boolean;
}

// Fallback bookmarked posts as shown in reference interactive profile
const elenaBookmarks = [
  {
    id: "bookmark-elena-1",
    title: "On Typography and Layout",
    slug: "on-typography-and-layout",
    excerpt:
      "An exploration of the core principles that define beautiful, readable typesetting. Bringhurst bridges the gap between traditional craft and digital precision.",
    coverImage:
      "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80",
    status: "published" as const,
    updatedAt: new Date(),
    contentHtml: null,
    author: {
      firstName: "Robert",
      lastName: "Bringhurst",
      username: "bringhurst",
    },
  },
  {
    id: "bookmark-elena-2",
    title: "The Design of Everyday Things",
    slug: "the-design-of-everyday-things",
    excerpt:
      "An essential guide to how design serves people and why good design starts with an understanding of human psychology.",
    coverImage:
      "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80",
    status: "published" as const,
    updatedAt: new Date(),
    contentHtml: null,
    author: {
      firstName: "Don",
      lastName: "Norman",
      username: "don_norman",
    },
  },
];

export default function ProfileClient({
  user,
  isOwner,
  publishedPosts,
  draftPosts,
  readingListPosts,
  isFollowing = false,
  followerCount = 0,
  followingCount = 0,
  isSignedIn = false,
}: ProfileClientProps) {
  const [activeTab, setActiveTab] = useState<
    "articles" | "drafts" | "readingList"
  >("articles");

  const cleanFullName =
    user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : user.firstName || user.username || "Author";

  const isMockElena = user.id === "fallback-elena";

  // Use mock bookmarks for Elena
  const activeBookmarks = isMockElena ? elenaBookmarks : readingListPosts;

  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState(user.bio || "");
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [followers, setFollowers] = useState(followerCount);

  const startEditing = () => {
    setBioInput(user.bio || "");
    setIsEditingBio(true);
  };

  const handleSaveBio = async () => {
    setIsSavingBio(true);
    try {
      await updateProfile({ bio: bioInput });
      setIsEditingBio(false);
    } catch (err) {
      console.error(err);
      alert("Failed to update bio");
    } finally {
      setIsSavingBio(false);
    }
  };

  return (
    <main className="flex-grow w-full max-w-[720px] mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-20">
      {/* Profile Header */}
      <section className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 mb-10 sm:mb-16">
        {/* Avatar */}
        <div className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full overflow-hidden border border-outline-variant/60 shrink-0 bg-surface-container shadow-sm">
          {user.imageUrl ? (
            <img
              alt={`Profile Photo of ${cleanFullName}`}
              className="w-full h-full object-cover"
              src={user.imageUrl}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-secondary-container text-primary font-headline text-3xl sm:text-4xl font-bold">
              {cleanFullName[0].toUpperCase()}
            </div>
          )}
        </div>

        {/* User Info & Actions */}
        <div className="text-center sm:text-left flex flex-col items-center sm:items-start gap-3 sm:gap-4 w-full min-w-0">
          <h1 className="font-headline text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-bold leading-[1.15] tracking-tight text-primary break-words">
            {cleanFullName}
          </h1>

          {isEditingBio ? (
            <div className="flex flex-col gap-3 w-full max-w-lg">
              <textarea
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-md p-3 font-body text-base text-primary focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-y min-h-[90px] transition-all"
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                disabled={isSavingBio}
                placeholder="Focusing on digital quietness and functional design."
              />
              <div className="flex gap-2 justify-end w-full">
                <button
                  type="button"
                  onClick={() => setIsEditingBio(false)}
                  disabled={isSavingBio}
                  className="font-label text-xs uppercase tracking-wider px-3.5 py-2 border border-outline-variant rounded hover:bg-surface-container text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBio}
                  disabled={isSavingBio}
                  className="font-label text-xs uppercase tracking-wider px-4 py-2 bg-primary text-on-primary rounded hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {isSavingBio ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center sm:items-start gap-2.5 w-full">
              <p className="font-body text-base sm:text-lg leading-[1.7] text-secondary max-w-xl break-words">
                {user.bio || "Focusing on digital quietness and functional design."}
              </p>
              <div className="font-label text-xs sm:text-[13px] leading-normal text-secondary flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                <span>
                  {followers.toLocaleString()}{" "}
                  {followers === 1 ? "follower" : "followers"}
                </span>
                <span>·</span>
                <span>{followingCount.toLocaleString()} following</span>
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="flex items-center gap-1.5 text-secondary hover:text-primary transition-colors font-label text-xs sm:text-[13px] uppercase tracking-wider cursor-pointer mt-1 py-1 px-2 -ml-2 rounded hover:bg-surface-container"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Bio</span>
                </button>
              )}
            </div>
          )}

          {!isOwner && (
            <div className="mt-1 sm:mt-2">
              <FollowButton
                targetUserId={user.id}
                initialIsFollowing={isFollowing}
                isSignedIn={isSignedIn}
                onToggle={(nowFollowing) => {
                  setFollowers((prev) =>
                    nowFollowing ? prev + 1 : Math.max(0, prev - 1)
                  );
                }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Tabs Menu */}
      <nav
        className="flex gap-4 sm:gap-8 border-b border-outline-variant/40 mb-8 sm:mb-12 overflow-x-auto no-scrollbar scrollbar-none"
        aria-label="Profile tabs"
      >
        <button
          type="button"
          onClick={() => setActiveTab("articles")}
          className={`font-label text-xs sm:text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all border-b-2 whitespace-nowrap shrink-0 ${activeTab === "articles"
            ? "text-primary border-primary font-semibold"
            : "text-secondary border-transparent hover:text-primary hover:border-outline-variant"
            }`}
        >
          Articles ({publishedPosts.length})
        </button>

        {isOwner && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab("drafts")}
              className={`font-label text-xs sm:text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all border-b-2 whitespace-nowrap shrink-0 ${activeTab === "drafts"
                ? "text-primary border-primary font-semibold"
                : "text-secondary border-transparent hover:text-primary hover:border-outline-variant"
                }`}
            >
              Drafts ({draftPosts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("readingList")}
              className={`font-label text-xs sm:text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all border-b-2 whitespace-nowrap shrink-0 ${activeTab === "readingList"
                ? "text-primary border-primary font-semibold"
                : "text-secondary border-transparent hover:text-primary hover:border-outline-variant"
                }`}
            >
              Reading List ({activeBookmarks.length})
            </button>
          </>
        )}
      </nav>

      {/* ARTICLES TAB */}
      {activeTab === "articles" && (
        <ArticlesTab publishedPosts={publishedPosts} />
      )}

      {/* DRAFTS TAB */}
      {activeTab === "drafts" && isOwner && (
        <DraftsTab draftPosts={draftPosts} />
      )}

      {/* READING LIST TAB */}
      {activeTab === "readingList" && isOwner && (
        <ReadingListTab activeBookmarks={activeBookmarks} />
      )}
    </main>
  );
}
