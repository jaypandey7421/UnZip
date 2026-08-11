import {
  pgTable,
  pgEnum,
  text,
  uuid,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { defineRelations } from "drizzle-orm";

// ============================================================================
// ENUMS
// ============================================================================

export const postStatusEnum = pgEnum("post_status", ["draft", "published"]);
export const mediaTypeEnum = pgEnum("media_type", ["image", "gif"]);

// ============================================================================
// USERS
// Synced from Clerk via webhook (user.created / user.updated / user.deleted).
// We use the Clerk userId directly as our primary key (text, e.g. "user_xxx")
// instead of generating our own uuid — avoids a lookup table and keeps every
// FK a direct match against Clerk's id.
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(), // Clerk user id
    username: text("username").notNull(),
    email: text("email").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    imageUrl: text("image_url"),
    bio: text("bio"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("users_username_idx").on(table.username),
    uniqueIndex("users_email_idx").on(table.email),
  ]
);

// ============================================================================
// POSTS
// content stores the raw TipTap JSON (the source of truth, used to re-load
// the editor for edits). contentHtml is a cached server-rendered version so
// the reading page doesn't have to hydrate TipTap just to display text.
// likeCount / commentCount are denormalized counters — cheaper than COUNT(*)
// on every page load. Update them inside the same transaction as the
// like/comment insert-or-delete so they never drift.
// ============================================================================

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    title: text("title").notNull(),
    slug: text("slug").notNull(),
    excerpt: text("excerpt"),
    coverImage: text("cover_image"), // URL from cloud storage

    content: jsonb("content").notNull(), // TipTap JSON document
    contentHtml: text("content_html"), // cached render for display/SEO

    status: postStatusEnum("status").notNull().default("draft"),

    readTimeMinutes: integer("read_time_minutes"),
    viewCount: integer("view_count").notNull().default(0),
    likeCount: integer("like_count").notNull().default(0),
    commentCount: integer("comment_count").notNull().default(0),

    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("posts_slug_idx").on(table.slug),
    index("posts_author_idx").on(table.authorId),
    // Powers the main feed query: published posts, newest first
    index("posts_status_published_idx").on(table.status, table.publishedAt),
  ]
);

// ============================================================================
// COMMENTS
// Self-referencing parentId gives one level of "reply" or infinite nesting —
// your call on the UI. deletedAt is a SOFT delete: if someone deletes a
// comment that has replies, you don't want to orphan the thread, so instead
// of removing the row you blank the content and render "[deleted]" while
// keeping the replies attached.
// ============================================================================

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): any => comments.id, {
      onDelete: "cascade",
    }),

    content: text("content").notNull(),

    likeCount: integer("like_count").notNull().default(0),
    replyCount: integer("reply_count").notNull().default(0),

    isEdited: boolean("is_edited").notNull().default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }), // soft delete

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("comments_post_idx").on(table.postId),
    index("comments_parent_idx").on(table.parentId),
    index("comments_author_idx").on(table.authorId),
  ]
);

// ============================================================================
// LIKES
// Two separate tables (rather than one polymorphic "likes" table) because
// Drizzle/Postgres don't have a clean way to express "FK to post OR
// comment" with real referential integrity. Composite PK (userId, postId)
// both enforces "one like per user per post" AND gives you a free unique
// index to check "has this user already liked this?" in O(1).
// ============================================================================

export const postLikes = pgTable(
  "post_likes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index("post_likes_post_idx").on(table.postId),
  ]
);

export const commentLikes = pgTable(
  "comment_likes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    commentId: uuid("comment_id")
      .notNull()
      .references(() => comments.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.commentId] }),
    index("comment_likes_comment_idx").on(table.commentId),
  ]
);

// ============================================================================
// TAGS
// Simple many-to-many via a join table. Skip this whole block if you don't
// need tag-based browsing/filtering yet.
// ============================================================================

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("tags_name_idx").on(table.name),
    uniqueIndex("tags_slug_idx").on(table.slug),
  ]
);

export const postTags = pgTable(
  "post_tags",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.postId, table.tagId] }),
    index("post_tags_tag_idx").on(table.tagId),
  ]
);

// ============================================================================
// MEDIA
// Tracks every file uploaded to your cloud storage (S3, Cloudinary,
// UploadThing, R2 — whatever you land on), independent of the provider.
// storageKey is the provider-specific path/id used to delete the file later;
// url is what you actually render. Keeping this table means you can run a
// cleanup job for images a user uploaded into the TipTap editor but never
// published (orphaned uploads), instead of leaking storage forever.
// ============================================================================

export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    uploaderId: text("uploader_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "set null" }),

    url: text("url").notNull(),
    storageKey: text("storage_key").notNull(), // provider path/key, needed to delete the file
    type: mediaTypeEnum("type").notNull(),
    fileSizeBytes: integer("file_size_bytes"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("media_uploader_idx").on(table.uploaderId),
    index("media_post_idx").on(table.postId),
  ]
);

// ============================================================================
// READING LIST
// "Save for later" bookmarks. Deliberately separate from postLikes — liking
// is a public signal on the post, saving is a private queue for the user,
// and the two don't have to move together (you can like a post without
// saving it, or save one without liking it). Composite PK enforces "a post
// can only be on a given user's reading list once" and gives an O(1) check
// for "is this already saved?".
//
// Note: "save an unfinished blog to finish later" does NOT need a table of
// its own — that's exactly what posts.status = "draft" already does. A
// draft is just a post row the author hasn't published yet, editable and
// re-loadable from its stored TipTap `content` like any other post.
// ============================================================================

export const readingList = pgTable(
  "reading_list",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index("reading_list_post_idx").on(table.postId),
    // Powers "my reading list, most recently saved first"
    index("reading_list_user_created_idx").on(table.userId, table.createdAt),
  ]
);

// ============================================================================
// FOLLOWS
// Self-referencing many-to-many on users: followerId is the person doing the
// following, followingId is the person being followed. Composite PK on
// (followerId, followingId) enforces "can't follow the same person twice"
// and gives an O(1) check for "am I already following them?". The extra
// index on followingId alone powers the reverse lookup — "who follows me" /
// follower counts — which the PK's column order doesn't cover efficiently.
// Enforce "a user can't follow themselves" at the application layer (Postgres
// CHECK constraints work too, but aren't set up here to keep this portable).
// ============================================================================

export const follows = pgTable(
  "follows",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    followingId: text("following_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.followerId, table.followingId] }),
    index("follows_following_idx").on(table.followingId),
  ]
);

// ============================================================================
// RELATIONS (Relational Queries v2 API — one place for every relation.
// Pass this to drizzle(client, { schema, relations }) instead of { schema }
// to enable db.query.posts.findMany({ with: { author: true, comments: true } }).
//
// Key renames from the old per-table relations() API:
//   fields -> from, references -> to, relationName -> alias
// Many-to-many across a join table (post <-> tag, user <-> saved post) now
// uses .through(joinTable.column) instead of manually wiring the join table
// as two separate one-to-many relations.
// ============================================================================

const schema = {
  users,
  posts,
  comments,
  postLikes,
  commentLikes,
  tags,
  postTags,
  media,
  readingList,
  follows,
};

export const dbRelations = defineRelations(schema, (r) => ({
  users: {
    posts: r.many.posts({
      alias: "postAuthor",
    }),
    comments: r.many.comments(),
    postLikes: r.many.postLikes(),
    commentLikes: r.many.commentLikes(),
    media: r.many.media(),
    
    // Direct access to the join-table rows (e.g. to read createdAt / sort order)
    readingList: r.many.readingList(),
    // Convenience many-to-many straight through to the saved posts themselves
    savedPosts: r.many.posts({
      from: r.users.id.through(r.readingList.userId),
      to: r.posts.id.through(r.readingList.postId),
    }),

    // Self many-to-many through `follows`, disambiguated with alias since
    // there are two FK paths (followerId, followingId) into the same table
    following: r.many.users({
      from: r.users.id.through(r.follows.followerId),
      to: r.users.id.through(r.follows.followingId),
      alias: "userFollowing",
    }),
    followers: r.many.users({
      from: r.users.id.through(r.follows.followingId),
      to: r.users.id.through(r.follows.followerId),
      alias: "userFollowers",
    }),
  },

  posts: {
    author: r.one.users({
      from: r.posts.authorId,
      to: r.users.id,
      alias: "postAuthor",
    }),
    comments: r.many.comments(),
    likes: r.many.postLikes(),
    media: r.many.media(),

    postTags: r.many.postTags(),
    tags: r.many.tags({
      from: r.posts.id.through(r.postTags.postId),
      to: r.tags.id.through(r.postTags.tagId),
    }),

    savedBy: r.many.users({
      from: r.posts.id.through(r.readingList.postId),
      to: r.users.id.through(r.readingList.userId),
    }),
  },

  comments: {
    post: r.one.posts({
      from: r.comments.postId,
      to: r.posts.id,
    }),
    author: r.one.users({
      from: r.comments.authorId,
      to: r.users.id,
    }),
    // Self-relation: a comment's parent and its replies share one alias pair
    parent: r.one.comments({
      from: r.comments.parentId,
      to: r.comments.id,
      alias: "commentReplies",
    }),
    replies: r.many.comments({
      alias: "commentReplies",
    }),
    likes: r.many.commentLikes(),
  },

  postLikes: {
    user: r.one.users({
      from: r.postLikes.userId,
      to: r.users.id,
    }),
    post: r.one.posts({
      from: r.postLikes.postId,
      to: r.posts.id,
    }),
  },

  commentLikes: {
    user: r.one.users({
      from: r.commentLikes.userId,
      to: r.users.id,
    }),
    comment: r.one.comments({
      from: r.commentLikes.commentId,
      to: r.comments.id,
    }),
  },

  tags: {
    postTags: r.many.postTags(),
    posts: r.many.posts({
      from: r.tags.id.through(r.postTags.tagId),
      to: r.posts.id.through(r.postTags.postId),
    }),
  },

  postTags: {
    post: r.one.posts({
      from: r.postTags.postId,
      to: r.posts.id,
    }),
    tag: r.one.tags({
      from: r.postTags.tagId,
      to: r.tags.id,
    }),
  },

  media: {
    uploader: r.one.users({
      from: r.media.uploaderId,
      to: r.users.id,
    }),
    post: r.one.posts({
      from: r.media.postId,
      to: r.posts.id,
    }),
  },

  readingList: {
    user: r.one.users({
      from: r.readingList.userId,
      to: r.users.id,
    }),
    post: r.one.posts({
      from: r.readingList.postId,
      to: r.posts.id,
    }),
  },

  follows: {
    // These share the "userFollowing" / "userFollowers" alias with the
    // many-to-many shortcuts defined on `users` above.
    follower: r.one.users({
      from: r.follows.followerId,
      to: r.users.id,
      alias: "userFollowing",
    }),
    following: r.one.users({
      from: r.follows.followingId,
      to: r.users.id,
      alias: "userFollowers",
    }),
  },
}));