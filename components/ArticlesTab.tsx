import Link from "next/link";

export interface Post {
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

interface ArticlesTabProps {
  publishedPosts: Post[];
}

export default function ArticlesTab({ publishedPosts }: ArticlesTabProps) {
  const getCleanCoverImage = (url: string | null) => {
    if (!url) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    if (url.includes("proton.me")) {
      return "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80";
    }
    return url;
  };

  return (
    <section className="flex flex-col gap-10">
      {publishedPosts.length > 0 ? (
        <div className="flex flex-col gap-6 sm:gap-8">
          {publishedPosts.map((post) => {
            const formattedPubDate = post.updatedAt
              ? new Date(post.updatedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Oct 12, 2023";

            return (
              <div
                key={post.id}
                className="group border-b border-outline-variant/30 pb-6 sm:pb-8 flex flex-row justify-between items-start gap-4 sm:gap-6"
              >
                <div className="flex flex-col flex-grow min-w-0">
                  <Link href={`/posts/${post.slug || post.id}`}>
                    <h3 className="font-headline text-lg sm:text-[22px] md:text-[24px] font-semibold text-primary group-hover:text-primary/70 transition-colors cursor-pointer mb-2 line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="font-body text-sm sm:text-base leading-[1.6] text-secondary mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-3">
                    {post.excerpt}
                  </p>
                  <div className="flex items-center gap-4 sm:gap-6 font-label text-[11px] sm:text-[12px] text-secondary uppercase tracking-widest">
                    <span>Published: {formattedPubDate}</span>
                  </div>
                </div>
                <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container relative rounded-sm">
                  <Link href={`/posts/${post.slug || post.id}`} className="absolute inset-0">
                    <img
                      src={getCleanCoverImage(post.coverImage)}
                      alt={post.title}
                      className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-102 transition-transform duration-400"
                    />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-surface-container-lowest border border-outline-variant/30 rounded-lg">
          <p className="text-secondary font-body text-body-md italic">
            No published articles yet.
          </p>
        </div>
      )}
    </section>
  );
}
