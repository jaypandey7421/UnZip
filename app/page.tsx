import { SignInButton, SignUpButton, Show } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "../db/index";
import { posts, users, readingList, tags, postTags } from "../db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import SaveButton from "@/components/SaveButton";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import Image from "next/image";
import Footer from "@/components/Footer";

export default async function Home() {
  const { userId } = await auth();

  // If signed in, redirect directly to the dedicated Feed page
  if (userId) {
    redirect("/feed");
  }

  // Query user's reading list to find which posts are saved
  let savedPostIds = new Set<string>();

  let featuredPosts: any[] = [];
  try {
    const dbPosts = await db
      .select({
        id: posts.id,
        slug: posts.slug,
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

    if (dbPosts.length > 0) {
      const postIds = dbPosts.map((p) => p.id);
      const postTagRows = await db
        .select({
          postId: postTags.postId,
          tagId: tags.id,
          name: tags.name,
          slug: tags.slug,
        })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(inArray(postTags.postId, postIds));

      featuredPosts = dbPosts.map((p) => ({
        ...p,
        tags: postTagRows
          .filter((t) => t.postId === p.id)
          .map((t) => t.name),
      }));
    }
  } catch (error) {
    console.error("Failed to query posts from database:", error);
  }

  // Curated fallback posts from design system reference
  const fallbackPosts = [
    {
      id: "fallback-1",
      slug: "the-architecture-of-silence",
      title: "The Architecture of Silence",
      excerpt:
        "Why negative space is not empty space, but the fundamental structure that gives meaning to the forms it surrounds. Exploring the psychology of visual quietness in digital interfaces.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAbGyYTaLo5XVkKoppm42hJ-lKCqKyvIq9iE3deFW6qyuFyqNWtF8mpeT_hCJtyJeXpVnfB5xz6_8Oya85dKE5qPePKy211su7cHkifX99C88KYAW-wX7fi20kBD9-bePGT-n5K5qRyh4HQ4HSkKMIL7yCT269vq6VXRLWSctNYla7nyp1JqZl_bRXHGoYtkkNdWky9hMvZ80z3b0kf9ahS5tUdTrXkVX_NI_qZrjg7GNQuWi5MZrI4",
      publishedAt: new Date("2024-10-12"),
      category: "Design",
      tags: ["Design", "Architecture"],
      readTimeMinutes: 5,
      author: {
        username: "brutalist_mind",
        firstName: "Dieter",
        lastName: "Rams",
        imageUrl: null,
      },
    },
    {
      id: "fallback-2",
      slug: "typographic-determinism",
      title: "Typographic Determinism",
      excerpt:
        "How the shape of the letters we read subtly alters the meaning of the words they form. An essay on the subconscious impact of functional typography in long-form reading.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuAPfvWqWE55_chZNfrAWKyHx57dK13t4F8VbUtXdOZg_rnTGL7lU6bsPbYBfNyWJCt_ECsZY6qG4mLCT90nUKpaxm6UAIhWHNYZTmQbXxHzpZfKBTksiyqJv2QtB4_wIcFZ60Hw8LCuQAvbSu9SqzjfluajLJ9Nqq4trpxvsLf8tVa4uJhFQPIaPKDcT--w9lLPjVsUOtaBZxh4x9PZnpygriSZX6rZy2hjyV4M6wV5os0oM99jSxNz",
      publishedAt: new Date("2024-10-10"),
      category: "Philosophy",
      tags: ["Philosophy", "Typography"],
      readTimeMinutes: 7,
      author: {
        username: "typesetter",
        firstName: "Gutenberg",
        lastName: "John",
        imageUrl: null,
      },
    },
    {
      id: "fallback-3",
      slug: "the-attention-economy-deficit",
      title: "The Attention Economy Deficit",
      excerpt:
        "Reclaiming cognitive bandwidth in an era of infinite scroll. Strategies for cultivating deep work habits by intentionally restricting access to high-dopamine digital environments.",
      coverImage:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
      publishedAt: new Date("2024-10-05"),
      category: "Culture",
      tags: ["Culture", "Focus"],
      readTimeMinutes: 10,
      author: {
        username: "calm_tech",
        firstName: "Mark",
        lastName: "Weiser",
        imageUrl: null,
      },
    },
  ];

  const displayPosts = featuredPosts.length > 0 ? featuredPosts : fallbackPosts;

  const getCleanCoverImage = (url: string | null) => {
    if (!url || url.includes("proton.me")) {
      return "/img/fallbackImage.jpg";
    }
    return url;
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen selection:bg-primary selection:text-on-primary">
      {/* TopNavBar */}
      <Navbar />

      {/* Hero Section */}
      <header className="pt-32 pb-24 md:pt-48 md:pb-32 px-5 md:px-16 max-w-[1280px] mx-auto relative overflow-hidden">
        <div className="max-w-[720px] mx-auto text-center relative z-10">
          <h1 className="font-display text-[44px] md:text-[64px] font-bold text-primary leading-[1.1] tracking-[-0.02em] mb-6">
            Digital quiet for
            <br />
            deep thinkers.
          </h1>
          <p className="font-body text-[18px] leading-[1.8] text-secondary mb-10 max-w-xl mx-auto">
            A sanctuary for prose. UnZip strips away the noise, leaving only the
            essential relationship between you, your thoughts, and the reader.
            No distractions, just pure focus.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Show when="signed-out">
              <SignUpButton mode="modal">
                <button className="w-full sm:w-auto bg-primary text-on-primary font-label text-[14px] font-medium px-8 py-4 rounded hover:opacity-90 transition-opacity uppercase tracking-wider cursor-pointer">
                  Start Writing
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link
                href="/new-story"
                className="w-full sm:w-auto bg-primary text-on-primary font-label text-[14px] font-medium px-8 py-4 rounded hover:opacity-90 transition-opacity uppercase tracking-wider text-center"
              >
                Start Writing
              </Link>
            </Show>
            <a
              href="#manifesto"
              className="w-full sm:w-auto border border-primary text-primary font-label text-[14px] font-medium px-8 py-4 rounded hover:bg-surface-container transition-colors uppercase tracking-wider text-center"
            >
              Read Manifesto
            </a>
          </div>
        </div>
        {/* Abstract geometric decoration, subtle */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-outline-variant/20 rounded-full z-0 pointer-events-none opacity-40"></div>
      </header>

      {/* Featured Essays / Works */}
      <section
        id="articles"
        className="py-20 px-5 md:px-16 max-w-[1280px] mx-auto border-t border-outline-variant/30 bg-surface-container-lowest"
      >
        <div className="flex justify-between items-end mb-12 border-b-2px">
          <div>
            <h2 className="font-display text-[28px] md:text-[32px] font-normal text-primary">
              Featured Work
            </h2>
          </div>
          <Link
            className="font-label text-[13px] text-primary flex items-center gap-2 hover:opacity-80 transition-opacity uppercase tracking-wider"
            href="/search"
          >
            Explore more
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </Link>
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

            const category =
              (Array.isArray(post.tags) && post.tags.length > 0
                ? typeof post.tags[0] === "string"
                  ? post.tags[0]
                  : post.tags[0]?.name
                : null) ||
              post.category ||
              "Essays";

            return (
              <div key={post.id || idx} className="group block">
                <article className="h-full flex flex-col justify-between">
                  <div>
                    <div className="aspect-[4/3] w-full mb-6 overflow-hidden bg-surface-container relative ">
                      <Link
                        href={`/posts/${post.slug || post.id}`}
                        className="absolute inset-0"
                      >
                        <Image
                          className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out grayscale group-hover:grayscale-0"
                          src={getCleanCoverImage(post.coverImage)}
                          alt={post.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                      </Link>
                      <SaveButton
                        postId={post.id}
                        initialSaved={savedPostIds.has(post.id)}
                        isSignedIn={!!userId}
                      />
                    </div>
                    <Link href={`/posts/${post.slug || post.id}`}>
                      <div>
                        <div className="flex items-center gap-3 mb-3">
                          <span className="font-label text-[11px] text-secondary uppercase tracking-wider bg-surface-variant px-2 py-0.5 rounded">
                            {category}
                          </span>
                          <span className="font-label text-[12px] text-secondary">
                            {dateStr}
                          </span>
                          {post.readTimeMinutes && (
                            <span className="font-label text-[12px] text-secondary/60 ml-auto">
                              {post.readTimeMinutes} min read
                            </span>
                          )}
                        </div>
                        <h3 className="font-headline text-[20px] font-bold text-primary mb-2 group-hover:text-secondary transition-colors leading-snug">
                          {post.title}
                        </h3>
                        <p className="font-body text-[15px] leading-[1.6] text-secondary line-clamp-3">
                          {post.excerpt}
                        </p>
                      </div>
                    </Link>
                  </div>
                  {post.author && (
                    <Link
                      href={`/profile/${post.author.username || "elena_rostova"}`}
                      className="mt-4 flex items-center gap-2 hover:opacity-80 transition-opacity w-fit"
                    >
                      {post.author.imageUrl ? (
                        <Image
                          className="w-6 h-6 rounded-full object-cover shrink-0"
                          src={post.author.imageUrl}
                          alt={post.author.username || ""}
                          width={24}
                          height={24}
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0 text-primary">
                          {(post.author.firstName || "U")[0]}
                        </div>
                      )}
                      <span className="font-label text-[12px] text-secondary">
                        By {post.author.firstName || post.author.username || "Anonymous"}
                      </span>
                    </Link>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* The Philosophy / Manifesto */}
      <section
        id="manifesto"
        className="py-32 px-5 bg-surface relative overflow-hidden"
      >
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-outline-variant/30 hidden md:block"></div>
        <div className="max-w-[720px] mx-auto relative z-10 bg-surface/80 backdrop-blur-sm py-8 md:px-8">
          <div className="text-center mb-12">
            <span className="font-label text-[12px] text-secondary uppercase tracking-widest mb-4 block font-semibold">
              The Philosophy
            </span>
            <h2 className="font-display text-[32px] md:text-[36px] font-normal text-primary">
              Reductive Minimalism
            </h2>
          </div>
          <div className="prose prose-lg mx-auto font-body text-[18px] leading-[1.8] text-primary space-y-8">
            <p className="first-letter:text-5xl first-letter:font-display first-letter:font-bold first-letter:mr-2 first-letter:float-left">
              We believe that reading and writing are acts of concentration that
              deserve an environment devoid of friction. UnZip is built on the
              principle of reductive minimalism—removing everything that is not
              absolutely necessary to the transfer of ideas.
            </p>
            <blockquote className="border-l-2 border-primary pl-6 my-10 italic text-secondary font-serif text-[19px]">
              &ldquo;Perfection is achieved, not when there is nothing more to
              add, but when there is nothing left to take away.&rdquo;
            </blockquote>
            <p>
              We reject heavy shadows and unnecessary ornamentation. Instead, we
              use hairline strokes and aggressive typographic hierarchy to create
              structure. The result is a calm, focused environment where the
              interface recedes to let prose breathe.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-24 px-5 bg-primary text-on-primary text-center">
        <div className="max-w-[720px] mx-auto">
          <h2 className="font-display text-[32px] md:text-[36px] font-bold text-on-primary mb-6">
            Your best work starts here.
          </h2>
          <p className="font-body text-[18px] text-on-primary/80 mb-10 max-w-md mx-auto">
            Join a community of writers and thinkers committed to clarity and focus.
          </p>
          <Show when="signed-out">
            <SignUpButton mode="modal">
              <button className="bg-on-primary text-primary font-label text-[14px] font-semibold px-10 py-4 rounded hover:bg-surface-variant transition-colors uppercase tracking-wider cursor-pointer">
                Join UnZip
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/new-story"
              className="bg-on-primary text-primary font-label text-[14px] font-semibold px-10 py-4 rounded hover:bg-surface-variant transition-colors uppercase tracking-wider inline-block"
            >
              Start Writing
            </Link>
          </Show>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
