import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-md border-b border-outline-variant/30">
      <div className="flex justify-between items-center h-16 px-5 md:px-16 max-w-[1280px] mx-auto w-full">
        <Link
          className="font-headline text-headline-sm font-bold tracking-tighter text-primary"
          href="/"
        >
          UnZip
        </Link>
        <div className="hidden md:flex gap-8 items-center">
          <Link
            className="font-label text-label-md tracking-wider text-secondary hover:text-primary transition-colors duration-200 cursor-pointer"
            href="/search"
          >
            Search
          </Link>
          <Link
            className="font-label text-label-md tracking-wider text-secondary hover:text-primary transition-colors duration-200 cursor-pointer"
            href="/feed"
          >
            Feed
          </Link>
          <Link
            className="font-label text-label-md tracking-wider text-secondary hover:text-primary transition-colors duration-200 cursor-pointer"
            href="/new-story"
          >
            Write
          </Link>
          <Link
            className="font-label text-label-md tracking-wider text-secondary hover:text-primary transition-colors duration-200 cursor-pointer"
            href="/#manifesto"
          >
            Our Story
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/search"
            aria-label="Search"
            className="text-secondary hover:text-primary transition-colors flex items-center justify-center p-2 rounded-full hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[22px]">search</span>
          </Link>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="hidden md:block font-label text-label-md text-secondary hover:text-primary transition-colors cursor-pointer">
                Sign In
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="bg-primary text-on-primary font-label text-label-md px-6 py-3 rounded-DEFAULT hover:opacity-90 transition-opacity cursor-pointer">
                Start Writing
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/new-story"
              className="bg-primary text-on-primary font-label text-label-md px-6 py-3 rounded-DEFAULT hover:opacity-90 transition-opacity"
            >
              Start Writing
            </Link>
            <UserButton />
          </Show>
        </div>
      </div>
    </nav>
  );
}
