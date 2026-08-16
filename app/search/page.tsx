import { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SearchClient from "@/components/SearchClient";
import { searchAll } from "../actions/search";

export const metadata: Metadata = {
  title: "Search - UnZip",
  description: "Search articles, authors, and topics on UnZip.",
};

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    tab?: "articles" | "authors" | "topics";
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const initialQuery = params?.q || "";
  const initialTab = params?.tab || "articles";

  // Perform server-side search for initial render/direct navigation
  const initialResults = await searchAll(initialQuery);

  return (
    <div className="min-h-screen flex flex-col font-body bg-background text-on-background">
      <Navbar />
      <div className="pt-16 flex-grow flex flex-col">
        <SearchClient
          initialResults={initialResults}
          initialTab={initialTab}
          initialQuery={initialQuery}
        />
      </div>
      <Footer />
    </div>
  );
}
