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
    <section className="flex flex-col gap-12">
      {publishedPosts.length > 0 ? (
        <div className="flex flex-col gap-8">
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
                className="group border-b border-outline-variant/30 pb-8 flex flex-row justify-between items-start gap-6"
              >
                <div className="flex flex-col flex-grow">
                  <Link href={`/posts/${post.slug || post.id}`}>
                    <h3 className="font-headline text-[24px] font-semibold text-primary group-hover:text-primary/70 transition-colors cursor-pointer mb-2">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="font-body text-[16px] leading-[1.6] text-secondary mb-4 line-clamp-3">
                    {post.excerpt}
                  </p>
                  <div className="flex items-center gap-6 font-label text-[12px] text-secondary uppercase tracking-widest">
                    <span>Published: {formattedPubDate}</span>
                  </div>
                </div>
                <div className="w-32 h-32 md:w-40 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container relative">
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
