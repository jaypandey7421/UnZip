import Navbar from "./Navbar";
import Footer from "./Footer";

export default function PostSkeleton() {
  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen">
      {/* Top Navigation Bar */}
      <Navbar />

      {/* Main Content Reader Skeleton */}
      <main className="max-w-[720px] mx-auto px-4 sm:px-6 md:px-8 py-10 sm:py-16 md:py-24 animate-pulse">
        {/* Article Header Skeleton */}
        <header className="mb-10 sm:mb-12">
          {/* Metadata pill / breadcrumb */}
          <div className="h-4 w-32 bg-surface-dim rounded-sm mb-4"></div>

          {/* Headline */}
          <div className="space-y-3 mb-6 sm:mb-8">
            <div className="h-8 sm:h-10 md:h-12 w-[95%] bg-surface-dim rounded-sm"></div>
            <div className="h-8 sm:h-10 md:h-12 w-[75%] bg-surface-dim rounded-sm"></div>
          </div>

          {/* Author info row */}
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-t border-b border-outline-variant/30 py-3.5 sm:py-4">
            <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-surface-dim shrink-0"></div>
              <div className="space-y-2 flex-grow min-w-0">
                <div className="h-4 w-36 bg-surface-dim rounded-sm"></div>
                <div className="h-3 w-28 bg-surface-dim rounded-sm"></div>
              </div>
            </div>
            <div className="h-7 w-20 bg-surface-dim rounded-DEFAULT shrink-0"></div>
          </div>
        </header>

        {/* Featured Hero Image Skeleton */}
        <div className="w-full aspect-[16/10] sm:aspect-[16/9] bg-surface-dim rounded-sm mb-8 sm:mb-12"></div>

        {/* Body Paragraphs Skeleton */}
        <div className="space-y-6 sm:space-y-8">
          <div className="space-y-3">
            <div className="h-4 w-full bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[96%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[92%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[78%] bg-surface-dim rounded-sm"></div>
          </div>

          <div className="space-y-3">
            <div className="h-4 w-[98%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[94%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[88%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[65%] bg-surface-dim rounded-sm"></div>
          </div>

          {/* Blockquote Skeleton */}
          <div className="border-l-2 border-surface-dim pl-6 py-2 my-8 sm:my-10 space-y-3">
            <div className="h-6 w-[90%] bg-surface-dim rounded-sm"></div>
            <div className="h-6 w-[70%] bg-surface-dim rounded-sm"></div>
          </div>

          <div className="space-y-3">
            <div className="h-4 w-[95%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[90%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[82%] bg-surface-dim rounded-sm"></div>
            <div className="h-4 w-[60%] bg-surface-dim rounded-sm"></div>
          </div>
        </div>

        {/* Interaction Bar Skeleton */}
        <div className="mt-16 sm:mt-24 md:mt-32 pt-6 sm:pt-8 border-t border-outline-variant/30 flex items-center justify-between">
          <div className="h-10 w-24 bg-surface-dim rounded-full"></div>
          <div className="flex gap-3 sm:gap-4">
            <div className="w-10 h-10 rounded-full bg-surface-dim"></div>
            <div className="w-10 h-10 rounded-full bg-surface-dim"></div>
          </div>
        </div>

        {/* Responses Section Skeleton */}
        <section className="mt-16 sm:mt-24 md:mt-32">
          <div className="h-7 w-44 bg-surface-dim rounded-sm mb-6 sm:mb-8"></div>

          {/* Author Box Skeleton */}
          <div className="p-4 sm:p-6 border border-outline-variant/30 rounded-lg space-y-4 mb-8 sm:mb-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-surface-dim shrink-0"></div>
              <div className="space-y-2 flex-grow">
                <div className="h-4 w-40 bg-surface-dim rounded-sm"></div>
                <div className="h-3 w-32 bg-surface-dim rounded-sm"></div>
              </div>
            </div>
            <div className="h-4 w-[90%] bg-surface-dim rounded-sm"></div>
          </div>

          {/* Comment Form Skeleton */}
          <div className="h-28 w-full bg-surface-dim rounded-lg"></div>
        </section>
      </main>

      {/* Recommended Posts (Read Next) Skeleton Grid */}
      <section className="bg-surface-container-lowest py-16 sm:py-20 md:py-24 border-t border-outline-variant/30">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-12 lg:px-16 animate-pulse">
          <div className="h-8 w-36 bg-surface-dim rounded-sm mb-8 sm:mb-10"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Card 1 */}
            <div className="space-y-4">
              <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-surface-dim rounded-lg"></div>
              <div className="h-4 w-24 bg-surface-dim rounded-sm"></div>
              <div className="h-6 w-full bg-surface-dim rounded-sm"></div>
              <div className="h-4 w-2/3 bg-surface-dim rounded-sm"></div>
            </div>

            {/* Card 2 */}
            <div className="space-y-4">
              <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-surface-dim rounded-lg"></div>
              <div className="h-4 w-24 bg-surface-dim rounded-sm"></div>
              <div className="h-6 w-full bg-surface-dim rounded-sm"></div>
              <div className="h-4 w-2/3 bg-surface-dim rounded-sm"></div>
            </div>

            {/* Card 3 */}
            <div className="space-y-4">
              <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-surface-dim rounded-lg"></div>
              <div className="h-4 w-24 bg-surface-dim rounded-sm"></div>
              <div className="h-6 w-full bg-surface-dim rounded-sm"></div>
              <div className="h-4 w-2/3 bg-surface-dim rounded-sm"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
