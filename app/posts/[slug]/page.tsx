import Navbar from "../../../components/Navbar";
import ReadingProgressBar from "../../../components/ReadingProgressBar";
import CommentForm from "../../../components/CommentForm";
import SaveButton from "../../../components/SaveButton";
import LikeButton from "../../../components/LikeButton";
import FollowButton from "../../../components/FollowButton";
import CommentLikeButton from "../../../components/CommentLikeButton";
import { db } from "../../../db/index";
import { posts, users, comments, readingList, follows, postLikes, commentLikes } from "../../../db/schema";
import { eq, desc, and, ne, count, inArray } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import Footer from "@/components/Footer";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Resilient fallback posts from the design system reference screen
const fallbackArticles: Record<string, any> = {
  "fallback-1": {
    id: "fallback-1",
    slug: "the-architecture-of-silence",
    title: "The Architecture of Silence",
    excerpt:
      "Why negative space is not empty space, but the fundamental structure that gives meaning to the forms it surrounds. Exploring the psychology of visual quietness in digital interfaces.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAbGyYTaLo5XVkKoppm42hJ-lKCqKyvIq9iE3deFW6qyuFyqNWtF8mpeT_hCJtyJeXpVnfB5xz6_8Oya85dKE5qPePKy211su7cHkifX99C88KYAW-wX7fi20kBD9-bePGT-n5K5qRyh4HQ4HSkKMIL7yCT269vq6VXRLWSctNYla7nyp1JqZl_bRXHGoYtkkNdWky9hMvZ80z3b0kf9ahS5tUdTrXkVX_NI_qZrjg7GNQuWi5MZrI4",
    publishedAt: new Date("2024-10-12"),
    category: "Design",
    readTimeMinutes: 8,
    likeCount: 1204,
    contentHtml: `
      <p>In an era defined by incessant notification pings and the algorithmic curation of our attention, silence has transformed from a naturally occurring phenomenon into a luxury commodity. The modern mind is constantly processing, parsing, and reacting. We have built cathedrals of noise, and in doing so, we have forgotten the profound architecture of silence.</p>
      <p>Consider the structure of a thought. It requires space to expand, an environment free from immediate contradiction or distraction to find its own weight. When we fill every interstitial moment—waiting for a train, standing in an elevator, the brief pause before sleep—with digital input, we strip the mind of its necessary whitespace.</p>
      <figure class="my-16">
        <img class="w-full h-auto rounded-sm" alt="Visualizing the spatial requirements of deep thought." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBbQ7xkoItxsCZ_sqbbdEDY2t0Ue_nyHPSXOe_GOmLTaMdUIr9BQt3ml-cD0fuI5kV96eDvh1iDU2AYWspmuQdFgd7R2ikBls2AHPTa42Z70dBEcKNRZoBBw1YasqG8-JlGXnvY6niSBXj7IN34ifWKeW7WSQD7L6Yhq2yUBXY6H8Zv3S9vGtm8liPNN707Xi3g2yY91UXqHp6w9Wus6ll1KfUtkUEs2fpMnzTfVpXd7DO-QRrxfIuv" />
        <figcaption class="text-center font-label text-caption text-secondary/60 mt-2">Visualizing the spatial requirements of deep thought.</figcaption>
      </figure>
      <blockquote class="border-l-2 border-primary pl-8 my-16 italic font-headline text-[32px] leading-[1.3] text-primary">
        "We are drowning in information, while starving for wisdom. The world henceforth will be run by synthesizers, people able to put together the right information at the right time, think critically about it, and make important choices wisely."
      </blockquote>
      <p>The practice of cultivating silence isn't merely about shutting off devices. It is an intentional design choice for our lives. Just as a typographer uses kerning and leading to make text readable, we must use quiet moments to make our lives legible.</p>
      <ul class="space-y-2 list-none ml-0 pl-0 my-6">
        <li class="relative pl-4 before:content-['-'] before:absolute before:left-0 before:text-[#0055FF] before:font-bold">Intentional disconnection rituals</li>
        <li class="relative pl-4 before:content-['-'] before:absolute before:left-0 before:text-[#0055FF] before:font-bold">Embracing boredom as a creative catalyst</li>
        <li class="relative pl-4 before:content-['-'] before:absolute before:left-0 before:text-[#0055FF] before:font-bold">Designing physical spaces that reject intrusion</li>
      </ul>
      <p>As we navigate this hyper-connected century, the most radical act of rebellion might simply be to sit still, in a quiet room, and let a single thought reach its natural conclusion without interference.</p>
    `,
    author: {
      username: "elena_rostova",
      firstName: "Elena",
      lastName: "Rostova",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
      bio: "Author & Cultural Critic",
    },
  },
  "fallback-2": {
    id: "fallback-2",
    slug: "typographic-determinism",
    title: "Typographic Determinism",
    excerpt:
      "How the shape of the letters we read subtly alters the meaning of the words they form. An essay on the subconscious impact of functional typography in long-form reading.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAPfvWqWE55_chZNfrAWKyHx57dK13t4F8VbUtXdOZg_rnTGL7lU6bsPbYBfNyWJCt_ECsZY6qG4mLCT90nUKpaxm6UAIhWHNYZTmQbXxHzpZfKBTksiyqJv2QtB4_wIcFZ60Hw8LCuQAvbSu9SqzjfluajLJ9Nqq4trpxvsLf8tVa4uJhFQPIaPKDcT--w9lLPjVsUOtaBZxh4x9PZnpygriSZX6rZy2hjyV4M6wV5os0oM99jSxNz",
    publishedAt: new Date("2024-10-10"),
    category: "Philosophy",
    readTimeMinutes: 7,
    likeCount: 843,
    contentHtml: `
      <p>How the shape of the letters we read subtly alters the meaning of the words they form. Typography is not merely a vehicle for language; it is an active partner in communication that shapes, shifts, and directs human attention.</p>
      <p>When we look at condensed modern interfaces, the layout communicates efficiency. In contrast, historical, serif-based editorial pages prompt cognitive slowdown and deeper reflection. We explore the design choices of typographers who seek to alter human focus.</p>
    `,
    author: {
      username: "typesetter",
      firstName: "Gutenberg",
      lastName: "John",
      imageUrl:
        "https://lh3.googleusercontent.com/aida/AP1WRLtMEQbEEPTXQVmou3JLylDw24CsDnR3HQAfDmCsD9b3NWii3pKCU6t03RTp8yNSxNuWrapngJI0P6-XW9DZWFjsH4J2xyu9ip7gS4cgPQPAjjg1KQ5lSlqdzIZJ9xR_jVVf9SyJ4EOHMIvZTDZV_PZLSgxjOXD8IyDirSFtjx3i0NukO1Ss7aPuC64CfMNUbt4paS-Iuqp3sa1dlbRPto1PNEv3sD8_jbMEOlBvzeaOGYO9MzEDPADFk6I",
      bio: "Typographical Historian",
    },
  },
  "fallback-3": {
    id: "fallback-3",
    slug: "the-attention-economy-deficit",
    title: "The Attention Economy Deficit",
    excerpt:
      "Reclaiming cognitive bandwidth in an era of infinite scroll. Strategies for cultivating deep work habits by intentionally restricting access to high-dopamine digital environments.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBGPGx3CSosNB43uBwEBqrn5EDonIrSf3EeU_9h5LnDQc9ojIvOVIriEcSpRLpmz9sviUY3H9AkNY03kUBgcGcCuf-G6r-ceyPV_arYIyS_gEgZaNGv0nWKw5zgZJYpJrkF_ZaeRBWbPpo3uP9ClvQ2i6GBgs1F3JLbzk3E0afdDVMIyGZhLJqx0niLBafQx134V2Eb3C-2i9jVOgrRG3VBEy74vCGiRl-KH4zJgCETvXv4EN1v2i1j",
    publishedAt: new Date("2024-10-05"),
    category: "Culture",
    readTimeMinutes: 10,
    likeCount: 912,
    contentHtml: `
      <p>Reclaiming cognitive bandwidth in an era of infinite scroll. We study methods for cultivating deep work habits by restricting high-dopamine inputs. The human attention span is shrinking under algorithmic micro-targeting, but active cognitive restructuring can reclaim focus.</p>
    `,
    author: {
      username: "calm_tech",
      firstName: "Mark",
      lastName: "Weiser",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuCDgoHUGJhwfWgq3yyBRezrA7WjMeyBT47RnEVoTj9cMyPyW_R_0IvrMQ-mvcT78Hz2LSXgYxBYwx981MU6eswCp_wAhMU3n3NjpuGESTsh-7NqfRjzIeG23TmxEf3PvnPCV2k3KVVzQsO3nArLjeMfbIrLpP7x0a00r0zhELyCO7jONKmHIjwKgOGIL7K4vEsIgigtRlu-HU4ikg4ksEHIE2gmHfW5_zKU0NWmIeAWaMKCYcYYC2iE",
      bio: "Chief Scientist & Quiet Designer",
    },
  },
  "the-brutalism-of-digital-interfaces": {
    id: "fallback-4",
    slug: "the-brutalism-of-digital-interfaces",
    title: "The Brutalism of Digital Interfaces",
    excerpt:
      "Why raw, unstyled utility is becoming the new premium aesthetic in software design.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDJayx6CUyC9VS_7kUlAzmLwjTDT3jg9YVWoZ7i-bkNNGHeCLevizea3yQr3-WrTPcXP5sRsNUGLwLJeL6Ipess3TSotifeXpkhKk5HAUjj8SyKiagMRsw315YmQ0hv6BoZzEq9DwkQVcBXbh9LUtolJpgfmuE78ZVmw34cVZKgKp8bGZPygJ0yLm7VnBUDz7bBodPYrX3aW4h7e6cmWNnmYIfJ4ltW6sKJNxKtJRMQxCPLMCIOSpZI",
    publishedAt: new Date("2024-10-12"),
    category: "Design Theory",
    readTimeMinutes: 4,
    likeCount: 520,
    contentHtml: `<p>Why raw, unstyled utility is becoming the new premium aesthetic in software design. Brutalist design rejects gradients, shadows, and rounded buttons in favor of high-contrast raw layouts, prioritizing readability and loading speed.</p>`,
    author: {
      username: "elena_rostova",
      firstName: "Elena",
      lastName: "Rostova",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
      bio: "Author & Cultural Critic",
    },
  },
  "in-praise-of-friction": {
    id: "fallback-5",
    slug: "in-praise-of-friction",
    title: "In Praise of Friction",
    excerpt:
      "When seamless experiences remove our agency, adding intentional difficulty might be the answer.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCY37N_rixer_z_1KVIQlOZUDsQBjlGymSnIHmCz2IHLc_MOsjSiZTzmbFsxFWyRvU9A41ACMxjknH2W61nUuZtUYsz0FdWhz8XAl58nptDvN14BPov0ELoSU3gTdahsOoTfOsV6MB_q90bpNNzVESw1cbaz7G_8Aad-1yLBEeN_9kUIHjVm6vp3wCdS-1-1AsShGMVN5BKhVXqqj2ci1J8uU7NkcR_3LXNl2ScntY4nm6mrSZKDZvl",
    publishedAt: new Date("2024-10-10"),
    category: "Philosophy",
    readTimeMinutes: 6,
    likeCount: 651,
    contentHtml: `<p>When seamless experiences remove our agency, adding intentional difficulty might be the answer. Friction makes actions deliberate. frictionless checkouts, auto-scrolling feeds, and one-tap interactions decrease critical thinking and direct human agency.</p>`,
    author: {
      username: "elena_rostova",
      firstName: "Elena",
      lastName: "Rostova",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
      bio: "Author & Cultural Critic",
    },
  },
  "the-48-hour-analog-reset": {
    id: "fallback-6",
    slug: "the-48-hour-analog-reset",
    title: "The 48-Hour Analog Reset",
    excerpt:
      "A practical guide to stepping away from the grid to recalibrate your attention span.",
    coverImage:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuD5ZLMsSsFtgYTVPgXbNbEPXPq0WATytad9musjEPWrkOQh0nLFhLfSmrxrV4f_ka3SjMrTlz1whXCMv6RTsFCylYCp2wgOIwpbmuPpjVTi-7hn6AzE1QMKbxa1GO2vBTywo2sOMTxDh7I6_grEWmBkwzHwk2Tu1TtsU6kZsxPYImM5tvEIG7-imUPs1HNKGgd2WgDqgmt7QrMOooh2VA9ymT5d03jam3uoifGVCw1rtzKCaC9-MzYY",
    publishedAt: new Date("2024-10-05"),
    category: "Lifestyle",
    readTimeMinutes: 8,
    likeCount: 782,
    contentHtml: `<p>A practical guide to stepping away from the grid to recalibrate your attention span. Steps include: turning off all digital notifications, designating physical reading binders, spending two days without internet access, and keeping a physical reflection journal.</p>`,
    author: {
      username: "elena_rostova",
      firstName: "Elena",
      lastName: "Rostova",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
      bio: "Author & Cultural Critic",
    },
  },
};

// Curated comments for fallbacks
const fallbackComments = [
  {
    id: "comment-1",
    content:
      "The analogy of typography applied to life's pacing is brilliant. We constantly seek 'content' without considering the 'leading' between moments that makes life comprehensible.",
    createdAt: new Date(Date.now() - 7200000), // 2 hours ago
    likeCount: 12,
    author: {
      username: "julian_vance",
      firstName: "Julian",
      lastName: "Vance",
      imageUrl:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuCDgoHUGJhwfWgq3yyBRezrA7WjMeyBT47RnEVoTj9cMyPyW_R_0IvrMQ-mvcT78Hz2LSXgYxBYwx981MU6eswCp_wAhMU3n3NjpuGESTsh-7NqfRjzIeG23TmxEf3PvnPCV2k3KVVzQsO3nArLjeMfbIrLpP7x0a00r0zhELyCO7jONKmHIjwKgOGIL7K4vEsIgigtRlu-HU4ikg4ksEHIE2gmHfW5_zKU0NWmIeAWaMKCYcYYC2iE",
    },
    replies: [
      {
        id: "reply-1",
        content:
          "Thank you, Julian. I think as designers of our own time, we often forget that negative space is an active design element, not just an empty void.",
        createdAt: new Date(Date.now() - 3600000), // 1 hour ago
        likeCount: 5,
        isAuthor: true,
        author: {
          username: "elena_rostova",
          firstName: "Elena",
          lastName: "Rostova",
          imageUrl:
            "https://lh3.googleusercontent.com/aida-public/AB6AXuDlSjOSqAjVImELQKlWq3uUbWZbySlAppp9ntU9-vQyBoHxyg0lKE5cVjHr5qjdocTmZrwzhr47DorlsmsKL2FCvQwt1yEDeZmQBOESA6IluE75P98_ywMMZe16Wfz5dWD-XZsK8NRPhEuiTQKA0FGBvoRqI4TKezW2ybw9QSKVSlZd3MQn485up6URqRdxl7D_3cheXALC2Lz6qeg1pHOAcpA99BynCTEHX6B1wxio8iB4PXIcQ72M",
        },
      },
    ],
  },
];

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const { userId } = await auth();

  let post: any = null;

  try {
    // 1. Attempt to query by slug
    const result = await db
      .select({
        id: posts.id,
        authorId: posts.authorId,
        title: posts.title,
        slug: posts.slug,
        excerpt: posts.excerpt,
        coverImage: posts.coverImage,
        contentHtml: posts.contentHtml,
        status: posts.status,
        readTimeMinutes: posts.readTimeMinutes,
        viewCount: posts.viewCount,
        likeCount: posts.likeCount,
        commentCount: posts.commentCount,
        publishedAt: posts.publishedAt,
        author: {
          id: users.id,
          username: users.username,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
          bio: users.bio,
        },
      })
      .from(posts)
      .leftJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.slug, slug))
      .limit(1);

    if (result.length > 0) {
      post = result[0];
    } else {
      // 2. Attempt to query by uuid if slug is in UUID format
      const isValidUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          slug
        );
      if (isValidUuid) {
        const resultById = await db
          .select({
            id: posts.id,
            authorId: posts.authorId,
            title: posts.title,
            slug: posts.slug,
            excerpt: posts.excerpt,
            coverImage: posts.coverImage,
            contentHtml: posts.contentHtml,
            status: posts.status,
            readTimeMinutes: posts.readTimeMinutes,
            viewCount: posts.viewCount,
            likeCount: posts.likeCount,
            commentCount: posts.commentCount,
            publishedAt: posts.publishedAt,
            author: {
              id: users.id,
              username: users.username,
              firstName: users.firstName,
              lastName: users.lastName,
              imageUrl: users.imageUrl,
              bio: users.bio,
            },
          })
          .from(posts)
          .leftJoin(users, eq(posts.authorId, users.id))
          .where(eq(posts.id, slug))
          .limit(1);

        if (resultById.length > 0) {
          post = resultById[0];
        }
      }
    }
  } catch (error) {
    console.error("Failed to query article from database:", error);
  }

  // 3. Fallback mock article check if database query yields nothing
  if (!post) {
    post =
      fallbackArticles[slug] ||
      fallbackArticles[slug.toLowerCase()] ||
      Object.values(fallbackArticles).find(
        (p) => p.slug.toLowerCase() === slug.toLowerCase()
      );
  }

  // If no article found anywhere, render 404
  if (!post) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center font-body bg-surface text-on-surface">
        <h1 className="font-headline text-headline-md mb-4">
          Article Not Found
        </h1>
        <p className="text-secondary mb-8">
          The requested article could not be located.
        </p>
        <Link
          href="/"
          className="border border-primary text-primary px-6 py-2 hover:bg-primary hover:text-on-primary transition-all font-label text-label-md"
        >
          Back to Homepage
        </Link>
      </div>
    );
  }

  // Fetch comments (real comments for DB posts, fallback for mock posts)
  let postComments: any[] = [];
  const isFallbackPost = post.id.startsWith("fallback");

  if (!isFallbackPost) {
    try {
      const dbComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          createdAt: comments.createdAt,
          likeCount: comments.likeCount,
          parentId: comments.parentId,
          author: {
            username: users.username,
            firstName: users.firstName,
            lastName: users.lastName,
            imageUrl: users.imageUrl,
          },
        })
        .from(comments)
        .leftJoin(users, eq(comments.authorId, users.id))
        .where(eq(comments.postId, post.id))
        .orderBy(desc(comments.createdAt));

      // Query which comments/replies the user has liked
      let likedCommentIds = new Set<string>();
      if (userId && dbComments.length > 0) {
        try {
          const userCommentLikes = await db
            .select({ commentId: commentLikes.commentId })
            .from(commentLikes)
            .where(
              and(
                eq(commentLikes.userId, userId),
                inArray(
                  commentLikes.commentId,
                  dbComments.map((c) => c.id)
                )
              )
            );
          likedCommentIds = new Set(
            userCommentLikes.map((cl) => cl.commentId)
          );
        } catch (e) {
          console.error("Failed to query user comment likes:", e);
        }
      }

      // Separate parent comments and replies (one nested tier)
      const parents = dbComments.filter((c) => !c.parentId);
      postComments = parents.map((parent) => ({
        ...parent,
        isLiked: likedCommentIds.has(parent.id),
        replies: dbComments
          .filter((c) => c.parentId === parent.id)
          .map((reply) => ({
            ...reply,
            isLiked: likedCommentIds.has(reply.id),
            isAuthor: reply.author?.username === post.author?.username,
          })),
      }));
    } catch (error) {
      console.error("Failed to query article comments:", error);
    }
  } else {
    postComments = fallbackComments;
  }

  // Fetch reading list bookmark state
  let isSaved = false;
  let savedPostIds = new Set<string>();
  if (userId) {
    try {
      const saved = await db
        .select({ postId: readingList.postId })
        .from(readingList)
        .where(eq(readingList.userId, userId));
      savedPostIds = new Set(saved.map((s) => s.postId));
      isSaved = savedPostIds.has(post.id);
    } catch (e) {
      console.error("Failed to check reading list bookmark:", e);
    }
  }

  // Fetch post like state
  let isLiked = false;
  if (userId && !isFallbackPost) {
    try {
      const likedRecord = await db
        .select({ userId: postLikes.userId })
        .from(postLikes)
        .where(
          and(
            eq(postLikes.userId, userId),
            eq(postLikes.postId, post.id)
          )
        )
        .limit(1);
      isLiked = likedRecord.length > 0;
    } catch (e) {
      console.error("Failed to check like status:", e);
    }
  }

  // Fetch "Read Next" recommended articles (dynamic from DB excluding current post, or fallback mock posts)
  let recommendedPosts: any[] = [];
  try {
    recommendedPosts = await db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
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
      .where(and(eq(posts.status, "published"), ne(posts.id, post.id)))
      .orderBy(desc(posts.publishedAt))
      .limit(3);
  } catch (error) {
    console.error("Failed to query recommended posts:", error);
  }

  // Fallback recommended posts mapping
  if (recommendedPosts.length < 3) {
    const list = Object.values(fallbackArticles).filter(
      (p) => p.slug !== post.slug
    );
    // Merge or pad recommendations
    recommendedPosts = [...recommendedPosts, ...list].slice(0, 3);
  }

  // Fetch author follow status and counts
  const authorId =
    post.author?.id ||
    post.authorId ||
    (isFallbackPost ? "fallback-elena" : post.author?.username || null);
  const isOwnPost = Boolean(userId && authorId && userId === authorId);

  let isFollowingAuthor = false;
  let authorFollowerCount = isFallbackPost ? 119000 : 0;
  let authorFollowingCount = isFallbackPost ? 416 : 0;

  if (authorId && !authorId.startsWith("fallback")) {
    try {
      const [followerRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followingId, authorId));

      const [followingRes] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followerId, authorId));

      authorFollowerCount = followerRes?.count || 0;
      authorFollowingCount = followingRes?.count || 0;

      if (userId && !isOwnPost) {
        const followRecord = await db
          .select({ followerId: follows.followerId })
          .from(follows)
          .where(
            and(
              eq(follows.followerId, userId),
              eq(follows.followingId, authorId)
            )
          )
          .limit(1);

        isFollowingAuthor = followRecord.length > 0;
      }
    } catch (error) {
      console.error("Failed to query author follow stats:", error);
    }
  }

  const formattedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    : "October 24, 2024";

  const cleanAuthorBio = post.author?.bio || "Author & Essayist";
  const cleanAuthorName =
    post.author?.firstName && post.author?.lastName
      ? `${post.author.firstName} ${post.author.lastName}`
      : post.author?.firstName || post.author?.username || "Elena Rostova";

  const totalComments =
    postComments.length +
    postComments.reduce((acc, c) => acc + (c.replies?.length || 0), 0);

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
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen selection:bg-primary selection:text-on-primary">
      {/* Scroll Reading Progress Bar */}
      <ReadingProgressBar />

      {/* Extracted Navbar */}
      <Navbar />

      {/* Main Content Reader Container */}
      <main className="max-w-[720px] mx-auto px-5 md:px-0 py-16 md:py-32">
        <article>
          <header className="mb-16">
            <div className="flex items-center gap-2 text-[#626262] font-label text-[13px] leading-[1.4] mb-4">
              <span className="uppercase tracking-widest text-primary font-semibold">
                {post.category || "Essays"}
              </span>
              <span>—</span>
              <time>{formattedDate}</time>
              <span>·</span>
              <span>{post.readTimeMinutes || 8} min read</span>
            </div>
            <h1 className="font-headline text-[40px] md:text-[64px] font-normal leading-[1.2] md:leading-[1.1] tracking-[-0.01em] md:tracking-[-0.02em] text-primary mb-8">
              {post.title}
            </h1>
            <div className="flex items-center gap-4 border-t border-b border-outline-variant/30 py-4">
              <Link
                href={`/profile/${post.author?.username || "elena_rostova"}`}
                className="flex items-center gap-4 hover:opacity-85 transition-opacity"
              >
                {post.author?.imageUrl ? (
                  <img
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                    src={post.author.imageUrl}
                    alt={cleanAuthorName}
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center text-sm font-bold shrink-0">
                    {cleanAuthorName[0]}
                  </div>
                )}
                <div>
                  <div className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
                    {cleanAuthorName}
                  </div>
                  <div className="font-label text-[13px] leading-[1.4] text-[#626262]">
                    {cleanAuthorBio}
                  </div>
                </div>
              </Link>
              {!isOwnPost && authorId && (
                <FollowButton
                  targetUserId={authorId}
                  initialIsFollowing={isFollowingAuthor}
                  isSignedIn={!!userId}
                  className="ml-auto bg-primary text-on-primary font-label text-xs px-4 py-1.5 rounded-DEFAULT hover:opacity-90 transition-opacity cursor-pointer inline-flex items-center justify-center"
                  followingClassName="ml-auto border border-outline-variant text-primary font-label text-xs px-4 py-1.5 rounded-DEFAULT hover:border-error hover:text-error transition-colors cursor-pointer inline-flex items-center justify-center bg-transparent"
                />
              )}
            </div>
          </header>

          {/* Featured Image */}
          <div className="w-full mb-10 overflow-hidden bg-surface-container rounded-sm">
            <img
              className="w-full h-auto object-cover max-h-[480px]"
              src={getCleanCoverImage(post.coverImage)}
              alt={post.title}
            />
          </div>

          {/* Render article HTML directly */}
          <div
            className="prose-content font-body text-[18px] leading-[1.8] space-y-8 text-[#444748] select-text"
            dangerouslySetInnerHTML={{
              __html: post.contentHtml || `<p>${post.excerpt}</p>`,
            }}
          />
        </article>

        {/* Interaction Bar */}
        <div className="mt-32 pt-8 border-t border-outline-variant/30 flex items-center justify-between">
          <LikeButton
            postId={post.id}
            initialLiked={isLiked}
            initialLikeCount={post.likeCount || 0}
            isSignedIn={!!userId}
          />
          <div className="flex gap-4">
            <button className="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-[#626262] hover:border-primary hover:text-primary hover:scale-105 transition-all cursor-pointer">
              <span className="material-symbols-outlined text-sm">share</span>
            </button>
            {/* Save Button reuse */}
            <SaveButton
              postId={post.id}
              initialSaved={isSaved}
              isSignedIn={!!userId}
              className="w-10 h-10 rounded-full border border-outline-variant/30 flex items-center justify-center text-[#626262] hover:border-primary hover:text-primary hover:scale-105 transition-all relative cursor-pointer"
            />
          </div>
        </div>

        {/* Responses (Comments) Section */}
        <section className="mt-32">
          <h3 className="font-headline text-[20px] font-semibold tracking-[-0.01em] mb-8 text-primary">
            Responses ({totalComments})
          </h3>

          {/* Author Bio Card box */}
          <div className="flex flex-col gap-8 mb-32 py-8 border-t border-b border-outline-variant/30 font-body">
            <div className="flex items-center justify-between">
              <Link
                href={`/profile/${post.author?.username || "elena_rostova"}`}
                className="flex items-center gap-4 hover:opacity-85 transition-opacity"
              >
                {post.author?.imageUrl ? (
                  <img
                    src={post.author.imageUrl}
                    alt={cleanAuthorName}
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center text-sm font-bold shrink-0">
                    {cleanAuthorName[0]}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-headline text-[20px] font-semibold text-primary">
                      Written by {cleanAuthorName}
                    </h4>
                  </div>
                  <div className="font-label text-[13px] leading-[1.4] text-[#626262] mt-1">
                    {authorFollowerCount.toLocaleString()}{" "}
                    {authorFollowerCount === 1 ? "follower" : "followers"}{" "}
                    <span className="mx-1">·</span>{" "}
                    {authorFollowingCount.toLocaleString()} following
                  </div>
                </div>
              </Link>
              {!isOwnPost && authorId && (
                <FollowButton
                  targetUserId={authorId}
                  initialIsFollowing={isFollowingAuthor}
                  isSignedIn={!!userId}
                  className="border border-primary text-primary font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] px-6 py-2 hover:bg-primary hover:text-on-primary transition-all duration-200 rounded-none cursor-pointer inline-flex items-center justify-center"
                  followingClassName="border border-outline-variant bg-surface-container text-primary font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] px-6 py-2 hover:border-error hover:text-error transition-all duration-200 rounded-none cursor-pointer inline-flex items-center justify-center"
                />
              )}
            </div>
            <p className="text-[16px] leading-[1.6] text-[#444748] leading-relaxed">
              {cleanAuthorBio}. Exploring the bounds of visual quietness and
              human cognition in hyper-connected spaces.
            </p>
          </div>

          {/* Comment submission form Client component */}
          <CommentForm postId={post.id} isSignedIn={!!userId} />

          {/* Comment Feed list */}
          <div className="space-y-8 mt-10">
            {postComments.length > 0 ? (
              postComments.map((comment, index) => {
                const commentDate = comment.createdAt
                  ? new Date(comment.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "numeric",
                  })
                  : "2 hours ago";

                const commenterName =
                  comment.author?.firstName && comment.author?.lastName
                    ? `${comment.author?.firstName} ${comment.author?.lastName}`
                    : comment.author?.firstName ||
                    comment.author?.username ||
                    "Julian Vance";

                return (
                  <div key={comment.id || index} className="flex gap-4">
                    {comment.author?.imageUrl ? (
                      <img
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                        src={comment.author?.imageUrl || ""}
                        alt={commenterName}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-xs font-bold shrink-0">
                        {commenterName[0]}
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
                          {commenterName}
                        </span>
                        <span className="font-label text-[13px] leading-[1.4] text-secondary">
                          {commentDate}
                        </span>
                      </div>
                      <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
                        {comment.content}
                      </p>
                      <div className="flex items-center gap-4 text-[#626262]">
                        <CommentLikeButton
                          commentId={comment.id}
                          initialLiked={comment.isLiked || false}
                          initialLikeCount={comment.likeCount || 0}
                          isSignedIn={!!userId}
                        />
                        <button className="hover:text-primary font-label text-xs cursor-pointer">
                          Reply
                        </button>
                      </div>

                      {/* Threaded Nested Replies */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="space-y-6 mt-6 pl-4 border-l border-outline-variant/30">
                          {comment.replies.map((reply: any, rIdx: number) => {
                            const replyDate = reply.createdAt
                              ? new Date(reply.createdAt).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  day: "numeric",
                                  hour: "numeric",
                                  minute: "numeric",
                                }
                              )
                              : "1 hour ago";

                            const replierName =
                              reply.author?.firstName && reply.author?.lastName
                                ? `${reply.author?.firstName} ${reply.author?.lastName}`
                                : reply.author?.firstName ||
                                reply.author?.username ||
                                "Elena Rostova";

                            return (
                              <div
                                key={reply.id || rIdx}
                                className="flex gap-3"
                              >
                                {reply.author?.imageUrl ? (
                                  <img
                                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-outline-variant/30"
                                    src={reply.author?.imageUrl || ""}
                                    alt={replierName}
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {replierName[0]}
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-baseline gap-2 mb-1">
                                    <span className="font-label text-[14px] font-medium leading-[1.2] tracking-[0.05em] text-primary">
                                      {replierName}
                                    </span>
                                    {reply.isAuthor && (
                                      <span className="bg-surface-container-highest text-primary text-[9px] uppercase px-1 rounded-sm tracking-wider font-semibold">
                                        Author
                                      </span>
                                    )}
                                    <span className="font-label text-[13px] leading-[1.4] text-secondary">
                                      {replyDate}
                                    </span>
                                  </div>
                                  <p className="font-body text-[16px] leading-[1.6] text-[#444748] mb-2">
                                    {reply.content}
                                  </p>
                                  <div className="flex items-center gap-2 text-secondary">
                                    <CommentLikeButton
                                      commentId={reply.id}
                                      initialLiked={reply.isLiked || false}
                                      initialLikeCount={reply.likeCount || 0}
                                      isSignedIn={!!userId}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-secondary font-body text-body-md italic">
                No responses yet. Be the first to share your thoughts!
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Recommended Posts Grid (Read Next) */}
      <section className="bg-surface-container-lowest py-24 border-t border-outline-variant/30">
        <div className="max-w-[1280px] mx-auto px-5 md:px-16">
          <h3 className="font-headline text-[32px] font-normal leading-[1.3] mb-12 text-primary">
            Read Next
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {recommendedPosts.map((rPost, idx) => {
              const rDateStr = rPost.publishedAt
                ? new Date(rPost.publishedAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
                : "Oct 12, 2024";

              const category = rPost.category || "Design Theory";
              const rPostSaved = userId && savedPostIds.has(rPost.id);

              return (
                <article key={rPost.id || idx} className="group cursor-pointer">
                  <div className="aspect-[4/3] w-full mb-6 overflow-hidden rounded-lg bg-surface-container relative">
                    <Link
                      href={`/posts/${rPost.slug || rPost.id}`}
                      className="absolute inset-0"
                    >
                      <img
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        src={getCleanCoverImage(rPost.coverImage)}
                        alt={rPost.title}
                      />
                    </Link>
                    {/* Embedded Save button inside coverage card */}
                    <SaveButton
                      postId={rPost.id}
                      initialSaved={!!rPostSaved}
                      isSignedIn={!!userId}
                      className="absolute top-3 right-3 z-20 p-2 rounded-sm bg-surface/80 backdrop-blur-sm text-[#626262] hover:text-primary transition-colors duration-200 group/bookmark hover:scale-105 cursor-pointer"
                    />
                  </div>
                  <div>
                    <Link href={`/posts/${rPost.slug || rPost.id}`}>
                      <div>
                        <div className="flex items-center gap-3 mb-3">
                          <span className="font-label text-caption text-secondary uppercase tracking-wider bg-surface-variant px-2 py-1 rounded-sm">
                            {category}
                          </span>
                          <span className="font-label text-caption text-secondary">
                            {rDateStr}
                          </span>
                          {rPost.readTimeMinutes && (
                            <span className="font-label text-caption text-secondary ml-auto">
                              • {rPost.readTimeMinutes} min read
                            </span>
                          )}
                        </div>
                        <h3 className="font-headline text-headline-sm text-primary mb-3 group-hover:text-secondary transition-colors">
                          {rPost.title}
                        </h3>
                        <p className="font-body text-body-md text-secondary line-clamp-3">
                          {rPost.excerpt}
                        </p>
                      </div>
                    </Link>
                    {rPost.author && (
                      <Link
                        href={`/profile/${rPost.author.username || "elena_rostova"}`}
                        className="flex items-center gap-2 mt-4 pt-2 border-t border-outline-variant/30 hover:opacity-80 transition-opacity w-fit"
                      >
                        {rPost.author.imageUrl ? (
                          <img
                            src={rPost.author.imageUrl}
                            alt={rPost.author.username || ""}
                            className="w-6 h-6 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-secondary-container flex items-center justify-center text-[10px] font-bold shrink-0">
                            {(rPost.author.firstName || "U")[0]}
                          </div>
                        )}
                        <span className="font-label text-xs text-[#626262]">
                          {rPost.author.firstName ||
                            rPost.author.username ||
                            "Elena Rostova"}
                        </span>
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
