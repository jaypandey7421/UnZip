import Link from "next/link";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">

      <main className="flex-grow flex items-center justify-center px-4 py-24 sm:py-32">
        <div className="max-w-[720px] w-full text-center space-y-8 flex flex-col items-center">
          <div className="space-y-4">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary">
              404
            </h1>
            <p className="font-body text-body-lg text-secondary max-w-md mx-auto">
              The silence is intentional, but this page isn&apos;t here. Even deep thinkers get lost sometimes.
            </p>
          </div>

          {/* Subtle abstract element */}
          <div className="w-16 h-px bg-outline-variant my-4" />

          <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
            <Link
              href="/"
              className="px-6 py-3 bg-primary text-on-primary font-label text-label-md rounded hover:opacity-90 transition-all shadow-sm"
            >
              Return Home
            </Link>
            <Link
              href="/feed"
              className="px-6 py-3 border border-outline-variant text-primary font-label text-label-md rounded hover:bg-surface-container-low transition-all"
            >
              Explore Feed
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
