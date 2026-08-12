import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { db } from "../db/index";
import { posts, users, readingList } from "../db/schema";
import { eq, desc } from "drizzle-orm";
import SaveButton from "@/components/SaveButton";
import Navbar from "@/components/Navbar";

export default async function Home() {
  const { userId } = await auth();

  // Query user's reading list to find which posts are saved
  let savedPostIds = new Set<string>();
  if (userId) {
    try {
      const saved = await db
        .select({ postId: readingList.postId })
        .from(readingList)
        .where(eq(readingList.userId, userId));
      savedPostIds = new Set(saved.map((s) => s.postId));
    } catch (e) {
      console.error("Failed to query reading list:", e);
    }
  }

  let featuredPosts: any[] = [];
  try {
    featuredPosts = await db
      .select({
        id: posts.id,
        title: posts.title,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        publishedAt: posts.publishedAt,
        readTimeMinutes: posts.readTimeMinutes,
        author: {
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
        },
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.status, "published"))
      .orderBy(desc(posts.publishedAt))
      .limit(3);
  } catch (error) {
    console.error("Failed to query posts from database:", error);
  }

  // Beautiful curated fallback posts from the design system reference
  const fallbackPosts = [
    {
      id: "fallback-1",
      title: "The Architecture of Silence",
      excerpt:
        "Why negative space is not empty space, but the fundamental structure that gives meaning to the forms it surrounds. Exploring the psychology of visual quietness in digital interfaces.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAbGyYTaLo5XVkKoppm42hJ-lKCqKyvIq9iE3deFW6qyuFyqNWtF8mpeT_hCJtyJeXpVnfB5xz6_8Oya85dKE5qPePKy211su7cHkifX99C88KYAW-wX7fi20kBD9-bePGT-n5K5qRyh4HQ4HSkKMIL7yCT269vq6VXRLWSctNYla7nyp1JqZl_bRXHGoYtkkNdWky9hMvZ80z3b0kf9ahS5tUdTrXkVX_NI_qZrjg7GNQuWi5MZrI4",
      publishedAt: new Date("2024-10-12"),
      category: "Design",
      readTimeMinutes: 5,
      author: {
        username: "brutalist_mind",
        firstName: "Dieter",
        lastName: "Rams",
      },
    },
    {
      id: "fallback-2",
      title: "Typographic Determinism",
      excerpt:
        "How the shape of the letters we read subtly alters the meaning of the words they form. An essay on the subconscious impact of functional typography in long-form reading.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAPfvWqWE55_chZNfrAWKyHx57dK13t4F8VbUtXdOZg_rnTGL7lU6bsPbYBfNyWJCt_ECsZY6qG4mLCT90nUKpaxm6UAIhWHNYZTmQbXxHzpZfKBTksiyqJv2QtB4_wIcFZ60Hw8LCuQAvbSu9SqzjfluajLJ9Nqq4trpxvsLf8tVa4uJhFQPIaPKDcT--w9lLPjVsUOtaBZxh4x9PZnpygriSZX6rZy2hjyV4M6wV5os0oM99jSxNz",
      publishedAt: new Date("2024-10-10"),
      category: "Philosophy",
      readTimeMinutes: 7,
      author: {
        username: "typesetter",
        firstName: "Gutenberg",
        lastName: "John",
      },
    },
    {
      id: "fallback-3",
      title: "The Attention Economy Deficit",
      excerpt:
        "Reclaiming cognitive bandwidth in an era of infinite scroll. Strategies for cultivating deep work habits by intentionally restricting access to high-dopamine digital environments.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
      publishedAt: new Date("2024-10-05"),
      category: "Culture",
      readTimeMinutes: 10,
      author: {
        username: "calm_tech",
        firstName: "Mark",
        lastName: "Weiser",
      },
    },
  ];

  const displayPosts = featuredPosts.length > 0 ? featuredPosts : fallbackPosts;

  const getCleanCoverImage = (url: string | null) => {
    if (!url) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    // If it's a proton drive preview link, it won't render directly in img src
    if (url.includes("proton.me")) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    return url;
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen selection:bg-primary selection:text-on-primary">
      {/* TopNavBar */}
      <Navbar />

      {/* Hero Section */}
      <header className="pt-32 pb-24 md:pt-48 md:pb-32 px-5 md:px-16 max-w-layout mx-auto relative overflow-hidden">
        <div className="max-w-content mx-auto text-center relative z-10">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary mb-6">
            Digital quiet for
            <br />
            deep thinkers.
          </h1>
          <p className="font-body text-body-lg text-secondary mb-10 max-w-xl mx-auto">
            A sanctuary for prose. UnZip strips away the noise, leaving only the
            essential relationship between you, your thoughts, and the reader. No
            distractions, just pure focus.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Show when="signed-out">
              <SignUpButton mode="modal">
                <button className="w-full sm:w-auto bg-primary text-on-primary font-label text-label-md px-8 py-4 rounded-DEFAULT btn-primary uppercase tracking-wider cursor-pointer">
                  Start Writing
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <a
                href="/write"
                className="w-full sm:w-auto bg-primary text-on-primary font-label text-label-md px-8 py-4 rounded-DEFAULT btn-primary uppercase tracking-wider text-center"
              >
                Start Writing
              </a>
            </Show>
            <a
              href="#manifesto"
              className="w-full sm:w-auto border border-primary text-primary font-label text-label-md px-8 py-4 rounded-DEFAULT btn-secondary uppercase tracking-wider text-center"
            >
              Read Manifesto
            </a>
          </div>
        </div>
        {/* Abstract geometric decoration, subtle */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-outline-variant/20 rounded-full z-0 pointer-events-none opacity-50"></div>
      </header>

      {/* Featured Essays */}
      <section
        id="articles"
        className="py-24 px-5 md:px-16 max-w-layout mx-auto border-t border-outline-variant/30 bg-surface-container-lowest"
      >
        <div className="flex justify-between items-end mb-12">
          <h2 className="font-display text-headline-md text-primary">Featured Work</h2>
          <a
            className="font-label text-label-md text-primary flex items-center gap-2 hover:opacity-80 transition-opacity uppercase tracking-wider"
            href="#"
          >
            Read more
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {displayPosts.map((post, idx) => {
            const dateStr = post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
              : "Oct 12, 2024";

            const category = post.category || "Writing";

            return (
              <article key={post.id || idx} className="group cursor-pointer">
                <div className="aspect-[4/3] w-full mb-6 overflow-hidden  bg-surface-container relative">
                  <img
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    src={getCleanCoverImage(post.coverImage)}
                    alt={post.title}
                  />
                  <SaveButton
                    postId={post.id}
                    initialSaved={savedPostIds.has(post.id)}
                    isSignedIn={!!userId}
                  />
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-label text-caption text-secondary uppercase tracking-wider bg-surface-variant px-2 py-1 rounded-sm">
                    {category}
                  </span>
                  <span className="font-label text-caption text-secondary">{dateStr}</span>
                  {post.readTimeMinutes && (
                    <span className="font-label text-caption text-secondary/60 ml-auto">
                      {post.readTimeMinutes} min read
                    </span>
                  )}
                </div>
                <h3 className="font-headline text-headline-sm text-primary mb-3 group-hover:text-secondary transition-colors">
                  {post.title}
                </h3>
                <p className="font-body text-body-md text-secondary line-clamp-3">
                  {post.excerpt}
                </p>
                {post.author && (
                  <div className="mt-4 flex items-center gap-2">
                    {post.author.imageUrl ? (
                      <img
                        className="w-6 h-6 rounded-full"
                        src={post.author.imageUrl}
                        alt={post.author.username || ""}
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold">
                        {(post.author.firstName || "U")[0]}
                      </div>
                    )}
                    <span className="font-label text-caption text-secondary">
                      By {post.author.firstName || post.author.username || "Anonymous"}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* The Philosophy */}
      <section id="manifesto" className="py-32 px-5 bg-surface relative overflow-hidden">
        {/* Minimalist decorative background line */}
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-outline-variant/30 hidden md:block"></div>
        <div className="max-w-content mx-auto relative z-10 bg-surface/80 backdrop-blur-sm py-8 md:px-8">
          <div className="text-center mb-12">
            <span className="font-label text-label-md text-secondary uppercase tracking-widest mb-4 block">
              The Philosophy
            </span>
            <h2 className="font-display text-headline-md text-primary">
              Reductive Minimalism
            </h2>
          </div>
          <div className="prose prose-lg mx-auto font-body text-body-lg text-primary space-y-8">
            <p className="first-letter:text-5xl first-letter:font-display first-letter:font-bold first-letter:mr-2 first-letter:float-left">
              We believe that reading and writing are acts of immense concentration that
              deserve an environment devoid of friction. UnZip is built on the principle
              of reductive minimalism—removing everything that is not absolutely necessary
              to the transfer of ideas.
            </p>
            <p>
              The visual language prioritizes high-impact typography and intentional negative
              space to reduce cognitive load. We rely on a balanced typographic pairing:
              a high-performance, technical sans-serif for impact, and a condensed functional
              face for reading.
            </p>
            <blockquote className="border-l-2 border-primary pl-6 my-10 italic text-secondary">
              "Perfection is achieved, not when there is nothing more to add, but when
              there is nothing left to take away."
            </blockquote>
            <p>
              We reject heavy shadows and unnecessary ornamentation. Instead, we use hairline
              strokes and aggressive typographic hierarchy to create structure. The result is
              a calm, focused environment where the interface recedes to let the prose
              breathe.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-24 px-5 bg-primary-container text-center">
        <div className="max-w-content mx-auto">
          <h2 className="font-display text-headline-md text-on-primary mb-6">
            Your best work starts here.
          </h2>
          <p className="font-body text-body-lg text-on-primary-container mb-10 max-w-md mx-auto">
            Join a community of writers and thinkers committed to clarity and focus.
          </p>
          <Show when="signed-out">
            <SignUpButton mode="modal">
              <button className="bg-on-primary text-primary font-label text-label-md px-10 py-4 rounded-DEFAULT hover:bg-surface-variant transition-colors uppercase tracking-wider cursor-pointer">
                Join UnZip
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <a
              href="/write"
              className="bg-on-primary text-primary font-label text-label-md px-10 py-4 rounded-DEFAULT hover:bg-surface-variant transition-colors uppercase tracking-wider"
            >
              Start Writing
            </a>
          </Show>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-12 bg-surface border-t border-outline-variant">
        <div className="max-w-[1280px] mx-auto px-5 md:px-16 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="font-headline text-headline-sm text-primary mb-4 md:mb-0">
            UnZip
          </div>
          <div className="flex gap-6 mb-4 md:mb-0">
            <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
              Privacy
            </a>
            <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
              Terms
            </a>
            <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
              Archive
            </a>
            <a className="font-body text-body-md text-secondary hover:text-primary transition-colors" href="#">
              RSS
            </a>
          </div>
          <div className="font-body text-body-md text-secondary text-sm">
            © 2026 UnZip. Designed for the focused mind.
          </div>
        </div>
      </footer>
    </div>
  );
}
