"use client";

import { useState, useEffect, useTransition, useCallback, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import FollowButton from "./FollowButton";
import {
  searchAll,
  SearchResultsResponse,
  SearchArticleResult,
  SearchAuthorResult,
  SearchTopicResult,
} from "../app/actions/search";

interface SearchClientProps {
  initialResults: SearchResultsResponse;
  initialTab?: "articles" | "authors" | "topics";
  initialQuery?: string;
}

export default function SearchClient({
  initialResults,
  initialTab = "articles",
  initialQuery = "",
}: SearchClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isSignedIn } = useUser();

  const [activeTab, setActiveTab] = useState<"articles" | "authors" | "topics">(
    initialTab
  );
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResultsResponse>(initialResults);
  const [isPending, startTransition] = useTransition();

  // Track the last queried trimmed search string to prevent duplicate requests
  // and avoid requests when trailing spaces are added
  const lastSearchedQueryRef = useRef<string>(initialQuery.trim());
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // URL sync helper
  const updateUrl = useCallback(
    (newQuery: string, newTab: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmedQuery = newQuery.trim();
      if (trimmedQuery) {
        params.set("q", trimmedQuery);
      } else {
        params.delete("q");
      }
      if (newTab && newTab !== "articles") {
        params.set("tab", newTab);
      } else {
        params.delete("tab");
      }
      const queryString = params.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;
      router.replace(nextUrl, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Execute search request
  const executeSearch = useCallback(
    (rawSearchTerm: string) => {
      const trimmedTerm = rawSearchTerm.trim();

      // If the trimmed query is identical to what we already queried, do NOT make a server request!
      if (trimmedTerm === lastSearchedQueryRef.current) {
        return;
      }

      // Record this trimmed query as the last searched query
      lastSearchedQueryRef.current = trimmedTerm;
      updateUrl(trimmedTerm, activeTab);

      if (!trimmedTerm) {
        setResults({
          articles: [],
          authors: [],
          topics: [],
          query: "",
        });
        return;
      }

      startTransition(async () => {
        try {
          const res = await searchAll(trimmedTerm);
          setResults(res);
        } catch (error) {
          console.error("Search failed:", error);
          setResults({
            articles: [],
            authors: [],
            topics: [],
            query: trimmedTerm,
          });
        }
      });
    },
    [activeTab, updateUrl]
  );

  // Debounced search when user pauses/stops typing
  useEffect(() => {
    const trimmed = query.trim();

    // If trimmed query is already equal to the last queried search, do nothing
    // (e.g. typing trailing spaces like "react " -> "react  ")
    if (trimmed === lastSearchedQueryRef.current) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      return;
    }

    // Clear any existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set 500ms debounce timer for pause in typing
    debounceTimerRef.current = setTimeout(() => {
      executeSearch(query);
    }, 500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, executeSearch]);

  // Handle Enter key press for immediate search
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      // Cancel pending debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      // Immediately perform search
      executeSearch(query);
    }
  };

  const handleTabClick = (tab: "articles" | "authors" | "topics") => {
    setActiveTab(tab);
    updateUrl(lastSearchedQueryRef.current, tab);
  };

  const handleClearQuery = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQuery("");
    lastSearchedQueryRef.current = "";
    updateUrl("", activeTab);
    setResults({
      articles: [],
      authors: [],
      topics: [],
      query: "",
    });
  };

  const handleTopicSelect = (topicName: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQuery(topicName);
    setActiveTab("articles");
    const trimmed = topicName.trim();
    lastSearchedQueryRef.current = trimmed;
    updateUrl(trimmed, "articles");

    startTransition(async () => {
      try {
        const res = await searchAll(trimmed);
        setResults(res);
      } catch (error) {
        console.error("Search failed:", error);
        setResults({
          articles: [],
          authors: [],
          topics: [],
          query: trimmed,
        });
      }
    });
  };

  const getCleanCoverImage = (url?: string | null) => {
    if (!url || url.includes("proton.me")) {
      return "/img/fallbackImage.jpg";
    }
    return url;
  };

  const getCleanAvatar = (url?: string | null) => {
    if (!url) {
      return "/img/fallbackImage.jpg";
    }
    return url;
  };

  const hasSearched = lastSearchedQueryRef.current.length > 0;

  return (
    <main className="flex-grow flex flex-col items-center w-full max-w-[720px] mx-auto px-5 md:px-0 py-12 md:py-16">
      {/* Search Input Section */}
      <div className="w-full mb-10">
        <div className="relative w-full">
          <span
            className="material-symbols-outlined absolute left-0 top-1/2 -translate-y-1/2 text-secondary text-2xl select-none pointer-events-none"
            data-icon="search"
          >
            search
          </span>

          <input
            id="searchInput"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search articles, authors, or topics..."
            autoComplete="off"
            autoFocus
            className="w-full bg-transparent border-0 border-b border-outline-variant pl-10 pr-10 py-4 font-headline text-headline-sm md:text-headline-md text-primary placeholder:text-outline-variant transition-all duration-200 focus:outline-none focus:border-b-primary"
          />

          {query && (
            <button
              onClick={handleClearQuery}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 -translate-y-1/2 text-secondary hover:text-primary transition-colors p-1 rounded-full cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          )}
        </div>

        {/* Faceted Filter Bar */}
        <div
          className="flex gap-6 sm:gap-8 mt-6 border-b border-outline-variant"
          id="filterTabs"
        >
          <button
            onClick={() => handleTabClick("articles")}
            className={`pb-2.5 font-display text-label-md transition-all cursor-pointer relative flex items-center gap-2 ${activeTab === "articles"
              ? "font-bold text-primary border-b-2 border-primary -mb-[1px]"
              : "text-secondary hover:text-primary border-b-2 border-transparent"
              }`}
          >
            <span>Articles</span>
            {hasSearched && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === "articles"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-secondary"
                  }`}
              >
                {results.articles.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabClick("authors")}
            className={`pb-2.5 font-display text-label-md transition-all cursor-pointer relative flex items-center gap-2 ${activeTab === "authors"
              ? "font-bold text-primary border-b-2 border-primary -mb-[1px]"
              : "text-secondary hover:text-primary border-b-2 border-transparent"
              }`}
          >
            <span>Authors</span>
            {hasSearched && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === "authors"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-secondary"
                  }`}
              >
                {results.authors.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabClick("topics")}
            className={`pb-2.5 font-display text-label-md transition-all cursor-pointer relative flex items-center gap-2 ${activeTab === "topics"
              ? "font-bold text-primary border-b-2 border-primary -mb-[1px]"
              : "text-secondary hover:text-primary border-b-2 border-transparent"
              }`}
          >
            <span>Topics</span>
            {hasSearched && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === "topics"
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-secondary"
                  }`}
              >
                {results.topics.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search Results Area */}
      <div className="w-full" id="searchResults">
        {isPending ? (
          <div className="w-full py-16 flex flex-col items-center justify-center gap-3 text-secondary">
            <span className="material-symbols-outlined animate-spin text-3xl">
              progress_activity
            </span>
            <p className="font-body text-body-md">Searching...</p>
          </div>
        ) : (
          <>
            {/* 1. ARTICLES TAB */}
            {activeTab === "articles" && (
              <div id="articlesContent" className="w-full flex flex-col gap-8">
                {!hasSearched ? (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      menu_book
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      Search for Articles
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      Enter keywords, article titles, author names, or concepts above to find stories across UnZip.
                    </p>
                  </div>
                ) : results.articles.length > 0 ? (
                  <div className="flex flex-col gap-8">
                    {results.articles.map((article: SearchArticleResult) => {
                      const formattedDate = article.publishedAt
                        ? new Date(article.publishedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                        : null;

                      const authorDisplayName = article.author
                        ? [article.author.firstName, article.author.lastName]
                          .filter(Boolean)
                          .join(" ") || article.author.username || "Anonymous"
                        : "Anonymous";

                      return (
                        <article
                          key={article.id}
                          className="group flex flex-col sm:flex-row gap-5 sm:gap-6 items-start pb-8 border-b border-outline-variant/30 transition-colors"
                        >
                          <Link
                            href={`/posts/${article.slug || article.id}`}
                            className="w-full sm:w-32 sm:h-32 h-44 flex-shrink-0 overflow-hidden  border border-outline-variant bg-surface-container block relative"
                          >
                            <Image
                              src={getCleanCoverImage(article.coverImage)}
                              alt={article.title}
                              fill
                              sizes="(max-width: 640px) 100vw, 128px"
                              className="object-cover group-hover:scale-105 transition-transform duration-300 grayscale group-hover:grayscale-0"
                            />
                          </Link>

                          <div className="flex-grow flex flex-col justify-between w-full">
                            <div>
                              <Link href={`/posts/${article.slug || article.id}`}>
                                <h3 className="font-display text-headline-sm font-bold text-primary group-hover:text-secondary transition-colors mb-2 line-clamp-2">
                                  {article.title}
                                </h3>
                              </Link>
                              {article.excerpt && (
                                <p className="font-body text-body-md text-secondary mb-3 line-clamp-2">
                                  {article.excerpt}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-3 font-label text-caption text-outline flex-wrap">
                              {article.author?.username ? (
                                <Link
                                  href={`/profile/${article.author.username}`}
                                  className="hover:text-primary transition-colors font-medium text-on-surface-variant"
                                >
                                  {authorDisplayName}
                                </Link>
                              ) : (
                                <span>{authorDisplayName}</span>
                              )}

                              {formattedDate && (
                                <>
                                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                                  <span>{formattedDate}</span>
                                </>
                              )}

                              {article.readTimeMinutes && (
                                <>
                                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                                  <span>{article.readTimeMinutes} min read</span>
                                </>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      search_off
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      No matching articles found
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      We couldn’t find any articles matching &ldquo;{lastSearchedQueryRef.current}&rdquo;. Try searching for different keywords or checking for spelling errors.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 2. AUTHORS TAB */}
            {activeTab === "authors" && (
              <div id="authorsContent" className="w-full flex flex-col gap-4">
                {!hasSearched ? (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      group
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      Search for Authors
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      Find writers and thinkers across UnZip by searching their name, username, or bio.
                    </p>
                  </div>
                ) : results.authors.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {results.authors.map((author: SearchAuthorResult) => {
                      const fullName = [author.firstName, author.lastName]
                        .filter(Boolean)
                        .join(" ") || author.username;

                      return (
                        <div
                          key={author.id}
                          className="flex items-center justify-between p-4 sm:p-5 border border-outline-variant rounded-lg hover:bg-surface-container-low transition-colors gap-4"
                        >
                          <Link
                            href={`/profile/${author.username}`}
                            className="flex items-center gap-4 flex-grow min-w-0"
                          >
                            <div className="w-12 h-12 rounded-full overflow-hidden border border-outline-variant flex-shrink-0 bg-surface-container relative">
                              <Image
                                src={getCleanAvatar(author.imageUrl)}
                                alt={fullName}
                                width={48}
                                height={48}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-display text-body-lg font-bold text-primary truncate hover:underline">
                                {fullName}
                              </h4>
                              {author.bio ? (
                                <p className="font-body text-caption text-secondary line-clamp-1">
                                  {author.bio}
                                </p>
                              ) : (
                                <p className="font-body text-caption text-secondary">
                                  @{author.username}
                                </p>
                              )}
                            </div>
                          </Link>

                          <div className="flex-shrink-0">
                            {author.isCurrentUser ? (
                              <span className="px-4 py-1.5 text-xs font-label text-secondary bg-surface-container border border-outline-variant rounded-full">
                                You
                              </span>
                            ) : (
                              <FollowButton
                                targetUserId={author.id}
                                initialIsFollowing={author.isFollowing}
                                isSignedIn={Boolean(isSignedIn)}
                                className="px-5 py-1.5 border border-primary rounded-full font-label text-label-md hover:bg-primary hover:text-on-primary transition-all cursor-pointer text-primary bg-transparent"
                                followingClassName="px-5 py-1.5 border border-outline-variant rounded-full font-label text-label-md text-secondary hover:border-error hover:text-error transition-all cursor-pointer bg-transparent"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      person_off
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      No matching authors found
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      We couldn’t find any authors matching &ldquo;{lastSearchedQueryRef.current}&rdquo;. Try checking the spelling or searching by username.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 3. TOPICS TAB */}
            {activeTab === "topics" && (
              <div id="topicsContent" className="w-full">
                {!hasSearched ? (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      label
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      Search for Topics
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      Discover topics and tags discussed across stories and essays on UnZip.
                    </p>
                  </div>
                ) : results.topics.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {results.topics.map((topic: SearchTopicResult) => (
                      <div
                        key={topic.id}
                        onClick={() => handleTopicSelect(topic.name)}
                        className="p-6 border border-outline-variant rounded-lg hover:bg-surface-container-low hover:border-primary/40 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-display text-headline-sm font-bold text-primary group-hover:text-secondary transition-colors mb-1">
                            {topic.name}
                          </h4>
                          <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors text-lg">
                            arrow_forward
                          </span>
                        </div>
                        <p className="font-body text-caption text-secondary">
                          {topic.articleCount}{" "}
                          {topic.articleCount === 1 ? "article" : "articles"}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 px-4 bg-surface-container-lowest border border-outline-variant/40 rounded-xl">
                    <span className="material-symbols-outlined text-4xl text-secondary/60 mb-3 block">
                      label_off
                    </span>
                    <h3 className="font-headline text-headline-sm font-semibold text-primary mb-2">
                      No matching topics found
                    </h3>
                    <p className="text-secondary font-body text-body-md max-w-md mx-auto">
                      We couldn’t find any topics matching &ldquo;{lastSearchedQueryRef.current}&rdquo;.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
