"use client";

import { useState } from "react";
import ArticlesTab from "./ArticlesTab";
import DraftsTab from "./DraftsTab";
import ReadingListTab from "./ReadingListTab";
import { updateProfile } from "../app/actions/profile";
import FollowButton from "./FollowButton";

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
      "https://lh3.googleusercontent.com/aida/AP1WRLtdaWAJgYQxZar_nzVgfPokHnfK0-M3EHN6A3LIRPOx4x-40dbHqcbRzpguHG1GYZj23b0tDU8M-Wli6Tyfx5MTA4hrYk6KZQ3WzGyL4JV1eHoAdxdVo-yEmLbsvcrQxO630Mr3d54RK9sp738zZ05HQgrn8zbljtFVfsXHj_l7J_TGKphRo8dYAH3iIPwImrwUz9dSzcJgoH8JjSqWIo6KzmePCGPl-oNsFZCicli9vdrHdT04L2ku1jE",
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
      "https://lh3.googleusercontent.com/aida/AP1WRLtdaWAJgYQxZar_nzVgfPokHnfK0-M3EHN6A3LIRPOx4x-40dbHqcbRzpguHG1GYZj23b0tDU8M-Wli6Tyfx5MTA4hrYk6KZQ3WzGyL4JV1eHoAdxdVo-yEmLbsvcrQxO630Mr3d54RK9sp738zZ05HQgrn8zbljtFVfsXHj_l7J_TGKphRo8dYAH3iIPwImrwUz9dSzcJgoH8JjSqWIo6KzmePCGPl-oNsFZCicli9vdrHdT04L2ku1jE",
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
    <main className="flex-grow w-full max-w-[720px] mx-auto px-5 py-12 md:py-24">
      {/* Profile Header */}
      <section className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-16">
        <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
          {user.imageUrl ? (
            <img
              alt={`Profile Photo of ${cleanFullName}`}
              className="w-full h-full object-cover grayscale hover:grayscale-0 transition-transform duration-400"
              src={user.imageUrl}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-secondary-container text-primary font-headline text-3xl font-bold">
              {cleanFullName[0].toUpperCase()}
            </div>
          )}
        </div>
        <div className="text-center md:text-left flex flex-col gap-4">
          <h1 className="font-headline text-[48px] md:text-[64px] font-bold leading-[1.1] tracking-[-0.02em] text-primary">
            {cleanFullName}
          </h1>
          {isEditingBio ? (
            <div className="flex flex-col gap-2 max-w-md w-full items-center md:items-start">
              <textarea
                className="w-full bg-transparent border border-outline-variant rounded p-2 font-body text-[16px] text-primary focus:ring-1 focus:ring-primary outline-none resize-y min-h-[80px]"
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                disabled={isSavingBio}
                placeholder="Focusing on digital quietness and functional design."
              />
              <div className="flex gap-2 justify-end w-full">
                <button
                  onClick={() => setIsEditingBio(false)}
                  disabled={isSavingBio}
                  className="font-label text-[12px] uppercase tracking-wider px-3 py-1.5 border border-outline-variant rounded text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveBio}
                  disabled={isSavingBio}
                  className="font-label text-[12px] uppercase tracking-wider px-3 py-1.5 bg-primary text-on-primary rounded hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {isSavingBio ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center md:items-start gap-2">
              <p className="font-body text-[18px] leading-[1.8] text-secondary max-w-md">
                {user.bio || "Focusing on digital quietness and functional design."}
              </p>
              <div className="font-label text-[13px] leading-[1.4] text-secondary flex items-center gap-1.5">
                <span>
                  {followers.toLocaleString()}{" "}
                  {followers === 1 ? "follower" : "followers"}
                </span>
                <span>·</span>
                <span>{followingCount.toLocaleString()} following</span>
              </div>
              {isOwner && (
                <button
                  onClick={startEditing}
                  className="flex items-center gap-1.5 text-secondary hover:text-primary transition-colors font-label text-[13px] uppercase tracking-wider cursor-pointer mt-1"
                >
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                  Edit Bio
                </button>
              )}
            </div>
          )}
          {!isOwner && (
            <div className="mt-2">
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
      <nav className="flex gap-8 border-b border-outline-variant mb-12">
        <button
          onClick={() => setActiveTab("articles")}
          className={`font-label text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all ${activeTab === "articles"
            ? "text-primary border-b-2 border-primary"
            : "text-secondary hover:text-primary"
            }`}
        >
          Articles
        </button>

        {isOwner && (
          <>
            <button
              onClick={() => setActiveTab("drafts")}
              className={`font-label text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all ${activeTab === "drafts"
                ? "text-primary border-b-2 border-primary"
                : "text-secondary hover:text-primary"
                }`}
            >
              Drafts
            </button>
            <button
              onClick={() => setActiveTab("readingList")}
              className={`font-label text-[14px] font-medium tracking-[0.05em] uppercase pb-3 cursor-pointer transition-all ${activeTab === "readingList"
                ? "text-primary border-b-2 border-primary"
                : "text-secondary hover:text-primary"
                }`}
            >
              Reading List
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
