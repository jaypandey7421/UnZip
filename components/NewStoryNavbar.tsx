"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { useState } from "react";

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
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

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
            <Link
              href="/"
              className="text-on-surface-variant hover:text-primary transition-colors font-label text-label-md tracking-wider"
            >
              Articles
            </Link>
            <Link
              href="/profile?tab=reading-list"
              className="text-on-surface-variant hover:text-primary transition-colors font-label text-label-md tracking-wider"
            >
              Reading List
            </Link>
            <Link
              href="/profile?tab=drafts"
              className="text-primary font-bold border-b-2 border-primary pb-0.5 font-label text-label-md tracking-wider"
            >
              Drafts
            </Link>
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

          {/* Quick Icon Tools */}
          <div className="relative flex items-center gap-2 text-on-surface-variant">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="notifications"
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container hover:text-primary transition-colors cursor-pointer"
              title="Notifications"
            >
              <span className="material-symbols-outlined text-[20px]">
                notifications
              </span>
            </button>

            {showNotifications && (
              <div className="absolute right-8 top-10 w-72 bg-surface-container-lowest border border-outline-variant shadow-lg rounded-sm p-4 z-50 text-xs text-on-surface">
                <div className="font-semibold text-primary mb-2 border-b border-outline-variant/40 pb-1">
                  Notifications
                </div>
                <p className="text-secondary">No unread notifications at this time.</p>
              </div>
            )}

            <button
              onClick={() => setShowSettings(!showSettings)}
              aria-label="settings"
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-surface-container hover:text-primary transition-colors cursor-pointer"
              title="Writing preferences"
            >
              <span className="material-symbols-outlined text-[20px]">
                tune
              </span>
            </button>

            {showSettings && (
              <div className="absolute right-0 top-10 w-64 bg-surface-container-lowest border border-outline-variant shadow-lg rounded-sm p-4 z-50 text-xs text-on-surface">
                <div className="font-semibold text-primary mb-2 border-b border-outline-variant/40 pb-1">
                  Editor Settings
                </div>
                <div className="space-y-2 text-secondary">
                  <div className="flex items-center justify-between">
                    <span>Auto-save drafts</span>
                    <span className="text-primary font-medium">Enabled</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Distraction-free mode</span>
                    <span className="text-primary font-medium">Standard</span>
                  </div>
                </div>
              </div>
            )}
          </div>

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
            />
          </div>
        </div>
      </div>
    </header>
  );
}
