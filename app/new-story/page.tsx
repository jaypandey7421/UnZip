import { auth } from "@clerk/nextjs/server";
import { SignInButton } from "@clerk/nextjs";
import { getStoryForEdit } from "../actions/newStory";
import NewStoryEditor, { InitialPostData } from "../../components/NewStoryEditor";
import Footer from "../../components/Footer";
import Link from "next/link";

interface PageProps {
  searchParams: Promise<{
    draftId?: string;
  }>;
}

export default async function NewStoryPage({ searchParams }: PageProps) {
  const { userId } = await auth();
  const params = await searchParams;

  // Authentication gate: Only signed-in users can write or save posts
  if (!userId) {
    return (
      <div className="min-h-screen flex flex-col font-body bg-background text-on-background">
        {/* Minimalist Header */}
        <header className="w-full border-b border-outline-variant/60 bg-surface">
          <div className="flex justify-between items-center px-5 md:px-16 py-4 max-w-[1280px] mx-auto">
            <Link
              href="/"
              className="font-display font-bold text-primary text-2xl tracking-tighter"
            >
              UnZip
            </Link>
            <div className="flex items-center gap-4">
              <SignInButton mode="modal">
                <button className="bg-primary text-on-primary font-label text-label-md px-5 py-2 rounded-sm hover:bg-surface-tint transition-colors cursor-pointer">
                  Sign In to Write
                </button>
              </SignInButton>
            </div>
          </div>
        </header>

        {/* Auth Gate Screen */}
        <main className="flex-grow flex items-center justify-center px-6 py-20">
          <div className="max-w-md w-full text-center flex flex-col items-center gap-6 bg-surface-container-lowest border border-outline-variant/60 p-8 sm:p-12 rounded-sm shadow-sm">
            <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[32px]">edit_note</span>
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-2xl font-bold text-primary">
                Sign in to Start Writing
              </h1>
              <p className="font-body text-secondary text-base leading-relaxed">
                Join the UnZip community of writers and deep thinkers to draft, publish, and share your stories.
              </p>
            </div>
            <SignInButton mode="modal">
              <button className="w-full bg-primary text-on-primary font-label text-label-md py-3 rounded-sm hover:bg-surface-tint transition-colors cursor-pointer shadow-sm">
                Sign In / Create Account
              </button>
            </SignInButton>
            <Link
              href="/"
              className="font-label text-xs text-secondary hover:text-primary transition-colors uppercase tracking-widest"
            >
              ← Return to homepage
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  // Load existing draft if requested
  let initialPost: InitialPostData | null = null;
  if (params?.draftId) {
    try {
      const story = await getStoryForEdit(params.draftId);
      if (story) {
        initialPost = {
          id: story.id,
          title: story.title,
          excerpt: story.excerpt,
          coverImage: story.coverImage,
          content: story.content as any,
          contentHtml: story.contentHtml,
          tags: story.tags,
          status: story.status,
        };
      }
    } catch (e) {
      console.warn("Failed to load draft for editing:", e);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <NewStoryEditor initialPost={initialPost} />
      <Footer />
    </div>
  );
}
