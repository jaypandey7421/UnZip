"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { User } from "lucide-react";

interface NewStoryNavbarProps {
  isSaving: boolean;
  isPublishing: boolean;
  saveStatusText: string;
  onSave: () => void;
  onPublish: () => void;
}

export default function NewStoryNavbar({
  isSaving,
  isPublishing,
  saveStatusText,
  onSave,
  onPublish,
}: NewStoryNavbarProps) {


  return (
    <header className="w-full sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60">
      <div className="flex justify-between items-center px-5 md:px-16 py-3.5 max-w-[1280px] mx-auto w-full">
        {/* Left: Brand & Navigation */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="font-display font-bold text-primary text-2xl tracking-tighter hover:opacity-85 transition-opacity"
          >
            UnZip
          </Link>
          <nav className="hidden md:flex gap-6 items-center">
            <span
              className="text-primary font-bold border-b-2 border-primary pb-0.5 font-label text-label-md tracking-wider"
            >
              Draft
            </span>
          </nav>
        </div>

        {/* Right: Actions, Status & Profile */}
        <div className="flex items-center gap-4 md:gap-6">
          {/* Status feedback */}
          {saveStatusText && (
            <span className="hidden sm:inline-block text-xs font-label text-secondary tracking-wide transition-opacity">
              {saveStatusText}
            </span>
          )}

          {/* Save & Publish Buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving || isPublishing}
              className="hidden sm:inline-flex items-center justify-center text-on-surface hover:text-primary font-label text-label-md px-4 py-2 border border-primary/40 hover:border-primary transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={onPublish}
              disabled={isSaving || isPublishing}
              className="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-surface-tint font-label text-label-md px-6 py-2 transition-colors duration-200 shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isPublishing ? "Publishing..." : "Publish"}
            </button>
          </div>

          {/* Profile UserButton */}
          <div className="flex items-center">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8 rounded-full border border-outline-variant",
                },
              }}
            >
              <UserButton.MenuItems>
                <UserButton.Link
                  label="Profile"
                  labelIcon={<User size="16px" />}
                  href="/profile"
                />
              </UserButton.MenuItems>
            </UserButton>
          </div>
        </div>
      </div>
    </header>
  );
}
