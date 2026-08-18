"use client";

import { useState, useEffect } from "react";
import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import { User, Menu, X, Search, PenSquare, BookOpen, Compass } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Close mobile menu on ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    if (isMobileMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const navLinks = [
    { label: "Search", href: "/search", icon: Search },
    { label: "Feed", href: "/feed", icon: Compass },
    { label: "Write", href: "/new-story", icon: PenSquare },
    { label: "Our Story", href: "/#manifesto", icon: BookOpen },
  ];

  return (
    <nav className="fixed top-0 w-full z-50 bg-surface/85 backdrop-blur-md border-b border-outline-variant/30">
      <div className="flex justify-between items-center h-16 px-4 sm:px-6 md:px-12 lg:px-16 max-w-[1280px] mx-auto w-full">
        {/* Brand */}
        <Link
          className="font-headline text-headline-sm font-bold tracking-tighter text-primary hover:opacity-85 transition-opacity"
          href="/"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          UnZip
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex gap-8 items-center">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.label}
                className={`font-label text-label-md tracking-wider transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? "text-primary font-semibold border-b-2 border-primary pb-0.5"
                    : "text-secondary hover:text-primary"
                }`}
                href={link.href}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
          {/* Quick Search Button */}
          <Link
            href="/search"
            aria-label="Search"
            className="text-secondary hover:text-primary transition-colors flex items-center justify-center p-2 rounded-full hover:bg-surface-container-high"
          >
            <Search className="w-5 h-5" />
          </Link>

          {/* Signed-Out Desktop/Mobile CTA */}
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="hidden md:block font-label text-label-md text-secondary hover:text-primary transition-colors cursor-pointer px-2 py-1">
                Sign In
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="hidden sm:inline-flex bg-primary text-on-primary font-label text-label-md px-4 py-2 md:px-5 md:py-2.5 rounded-DEFAULT hover:opacity-90 transition-opacity cursor-pointer">
                Start Writing
              </button>
            </SignUpButton>
          </Show>

          {/* Signed-In Desktop/Mobile CTA */}
          <Show when="signed-in">
            <Link
              href="/new-story"
              className="hidden sm:inline-flex bg-primary text-on-primary font-label text-label-md px-4 py-2 md:px-5 md:py-2.5 rounded-DEFAULT hover:opacity-90 transition-opacity"
            >
              Start Writing
            </Link>
            <UserButton>
              <UserButton.MenuItems>
                <UserButton.Link
                  label="Profile"
                  labelIcon={<User size="16px" />}
                  href="/profile"
                />
              </UserButton.MenuItems>
            </UserButton>
          </Show>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
            className="md:hidden text-secondary hover:text-primary p-2 rounded-full hover:bg-surface-container-high transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer / Dropdown */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 top-16 bg-black/20 backdrop-blur-[2px] z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Slide-down Panel */}
          <div className="relative z-50 md:hidden bg-surface/98 backdrop-blur-xl border-b border-outline-variant/30 shadow-lg px-6 py-6 animate-in slide-in-from-top-2 duration-200">
            <div className="flex flex-col space-y-4">
              {/* Navigation links */}
              <div className="flex flex-col space-y-1">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = pathname === link.href;
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-md tracking-wider transition-colors ${
                        isActive
                          ? "bg-surface-container-high text-primary font-bold"
                          : "text-secondary hover:text-primary hover:bg-surface-container"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{link.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Divider */}
              <div className="h-[1px] bg-outline-variant/30 w-full my-2" />

              {/* Mobile Auth actions */}
              <Show when="signed-out">
                <div className="flex flex-col gap-2.5 pt-1">
                  <SignUpButton mode="modal">
                    <button
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full bg-primary text-on-primary font-label text-label-md py-3 rounded-DEFAULT hover:opacity-90 transition-opacity text-center cursor-pointer font-medium"
                    >
                      Start Writing
                    </button>
                  </SignUpButton>
                  <SignInButton mode="modal">
                    <button
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full border border-outline-variant/80 text-primary font-label text-label-md py-2.5 rounded-DEFAULT hover:bg-surface-container transition-colors text-center cursor-pointer font-medium"
                    >
                      Sign In
                    </button>
                  </SignInButton>
                </div>
              </Show>

              <Show when="signed-in">
                <div className="flex flex-col gap-2.5 pt-1">
                  <Link
                    href="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-md tracking-wider text-secondary hover:text-primary hover:bg-surface-container transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>Your Profile</span>
                  </Link>
                  <Link
                    href="/new-story"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full bg-primary text-on-primary font-label text-label-md py-3 rounded-DEFAULT hover:opacity-90 transition-opacity text-center font-medium block"
                  >
                    Start Writing
                  </Link>
                </div>
              </Show>
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
