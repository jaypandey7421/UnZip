import Navbar from "./Navbar";
import Footer from "./Footer";

export default function ProfileSkeleton() {
  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <Navbar />

      {/* Main Content Canvas */}
      <main className="flex-grow w-full max-w-[720px] mx-auto px-5 md:px-0 py-16 md:py-24 flex flex-col gap-16 animate-pulse">
        {/* Profile Section Skeleton */}
        <section className="flex flex-col md:flex-row items-center md:items-start gap-8">
          {/* Avatar Skeleton */}
          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-surface-container-low border border-outline-variant shrink-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl text-surface-dim opacity-50">
              person
            </span>
          </div>

          {/* Bio Skeleton */}
          <div className="flex flex-col gap-4 w-full text-center md:text-left">
            <div className="h-10 md:h-12 w-56 bg-surface-dim rounded-sm mx-auto md:mx-0"></div>
            <div className="h-4 w-36 bg-surface-dim rounded-sm mx-auto md:mx-0"></div>

            <div className="flex flex-col gap-2 mt-2 items-center md:items-start">
              <div className="h-4 w-full max-w-[400px] bg-surface-dim rounded-sm"></div>
              <div className="h-4 w-3/4 max-w-[300px] bg-surface-dim rounded-sm"></div>
            </div>

            <div className="h-8 w-28 bg-surface-dim rounded-DEFAULT mt-2 mx-auto md:mx-0"></div>
          </div>
        </section>

        {/* Tabs Skeleton */}
        <section className="w-full border-b border-outline-variant/40 flex space-x-8 pb-3">
          <div className="h-6 w-20 bg-surface-dim rounded-sm"></div>
          <div className="h-6 w-20 bg-surface-dim rounded-sm"></div>
          <div className="h-6 w-28 bg-surface-dim rounded-sm"></div>
        </section>

        {/* Content Area - Article Cards Skeleton */}
        <section className="flex flex-col gap-10">
          {/* Card 1 */}
          <article className="flex flex-row justify-between items-start gap-6 border-b border-outline-variant/30 pb-8">
            <div className="flex flex-col flex-grow">
              <div className="h-7 w-3/4 bg-surface-dim rounded-sm mb-3"></div>
              <div className="space-y-2 mb-4">
                <div className="h-4 w-full bg-surface-dim rounded-sm"></div>
                <div className="h-4 w-5/6 bg-surface-dim rounded-sm"></div>
              </div>
              <div className="h-3 w-28 bg-surface-dim rounded-sm"></div>
            </div>
            <div className="w-32 h-32 md:w-40 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container rounded-sm"></div>
          </article>

          {/* Card 2 */}
          <article className="flex flex-row justify-between items-start gap-6 border-b border-outline-variant/30 pb-8">
            <div className="flex flex-col flex-grow">
              <div className="h-7 w-4/5 bg-surface-dim rounded-sm mb-3"></div>
              <div className="space-y-2 mb-4">
                <div className="h-4 w-full bg-surface-dim rounded-sm"></div>
                <div className="h-4 w-4/5 bg-surface-dim rounded-sm"></div>
              </div>
              <div className="h-3 w-32 bg-surface-dim rounded-sm"></div>
            </div>
            <div className="w-32 h-32 md:w-40 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container rounded-sm"></div>
          </article>

          {/* Card 3 */}
          <article className="flex flex-row justify-between items-start gap-6 border-b border-outline-variant/30 pb-8">
            <div className="flex flex-col flex-grow">
              <div className="h-7 w-2/3 bg-surface-dim rounded-sm mb-3"></div>
              <div className="space-y-2 mb-4">
                <div className="h-4 w-full bg-surface-dim rounded-sm"></div>
                <div className="h-4 w-3/4 bg-surface-dim rounded-sm"></div>
              </div>
              <div className="h-3 w-24 bg-surface-dim rounded-sm"></div>
            </div>
            <div className="w-32 h-32 md:w-40 md:h-28 shrink-0 overflow-hidden border border-outline-variant/30 bg-surface-container rounded-sm"></div>
          </article>
        </section>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
