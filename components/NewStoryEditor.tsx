"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { JSONContent, Editor } from "@tiptap/react";
import NewStoryNavbar from "./NewStoryNavbar";
import TipTapEditor from "./TipTapEditor";
import NewStoryPreviewModal from "./NewStoryPreviewModal";
import { uploadToCloudinaryClient, MAX_FILE_SIZE_BYTES } from "../lib/cloudinaryClient";
import { deleteCloudinaryMedia } from "../lib/cloudinary";
import { saveOrPublishStory } from "../app/actions/newStory";

export interface InitialPostData {
  id?: string;
  title?: string;
  excerpt?: string | null;
  coverImage?: string | null;
  content?: JSONContent | null;
  contentHtml?: string | null;
  tags?: string[];
  status?: "draft" | "published";
}

interface NewStoryEditorProps {
  initialPost?: InitialPostData | null;
}

const PRESET_TAGS = ["Architecture", "Silence", "Philosophy", "Design", "Culture", "Technology"];

function isContentEmpty(
  html?: string | null,
  json?: JSONContent | null,
  editor?: Editor | null
): boolean {
  if (editor) {
    const text = editor.getText().trim();
    const editorHtml = editor.getHTML();
    const hasMedia = /<(img|iframe|video|audio)/i.test(editorHtml);
    if (text.length > 0 || hasMedia) {
      return false;
    }
  }
  const cleanHtml = html || "";
  const text = cleanHtml.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  const hasMedia = /<(img|iframe|video|audio)/i.test(cleanHtml);
  if (text.length > 0 || hasMedia) {
    return false;
  }
  if (json && json.type === "doc" && Array.isArray(json.content) && json.content.length > 0) {
    const hasNode = json.content.some((node: any) => {
      if (node.type === "image") return true;
      if (node.text && node.text.trim().length > 0) return true;
      if (Array.isArray(node.content) && node.content.length > 0) {
        return node.content.some(
          (child: any) => child.type === "image" || (child.text && child.text.trim().length > 0)
        );
      }
      return false;
    });
    if (hasNode) return false;
  }
  return true;
}

export default function NewStoryEditor({ initialPost }: NewStoryEditorProps) {
  const router = useRouter();

  const [postId, setPostId] = useState<string | undefined>(initialPost?.id);
  const [title, setTitle] = useState<string>(initialPost?.title || "");
  const [contentJson, setContentJson] = useState<JSONContent | null>(initialPost?.content || null);
  const [contentHtml, setContentHtml] = useState<string>(initialPost?.contentHtml || "");
  const [coverImage, setCoverImage] = useState<string | null>(initialPost?.coverImage || null);
  const [coverStorageKey, setCoverStorageKey] = useState<string | null>(null);
  const [excerpt, setExcerpt] = useState<string>(initialPost?.excerpt || "");
  const [tags, setTags] = useState<string[]>(initialPost?.tags || []);
  const [tagInput, setTagInput] = useState<string>("");

  const [isCoverUploading, setIsCoverUploading] = useState(false);
  const [coverUploadProgress, setCoverUploadProgress] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [saveStatusText, setSaveStatusText] = useState<string>(
    initialPost?.id ? "Draft loaded" : ""
  );
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);

  // Clear specific validation error on change
  const clearError = (field: string) => {
    setValidationErrors((prev) => {
      const next = prev.filter((f) => f !== field);
      if (next.length === 0) {
        setErrorMessage(null);
      }
      return next;
    });
  };

  // Client-side Cover Image Upload to Cloudinary
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      alert("Cover image size exceeds the 2MB limit. Please upload an image under 2MB.");
      if (coverInputRef.current) {
        coverInputRef.current.value = "";
      }
      return;
    }

    try {
      setIsCoverUploading(true);
      setCoverUploadProgress(0);

      const result = await uploadToCloudinaryClient(
        file,
        "unzip_covers",
        (progress) => setCoverUploadProgress(progress)
      );

      const uploadedUrl = result.secure_url || result.url;
      setCoverImage(uploadedUrl);
      setCoverStorageKey(result.public_id);
      setSaveStatusText("Cover uploaded");
      clearError("coverImage");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload cover image.";
      console.error("Cover upload error:", error);
      alert(message);
    } finally {
      setIsCoverUploading(false);
      setCoverUploadProgress(0);
      if (coverInputRef.current) {
        coverInputRef.current.value = "";
      }
    }
  };

  // Remove Cover Image (with server-side Cloudinary deletion)
  const handleRemoveCover = async () => {
    if (coverStorageKey) {
      deleteCloudinaryMedia(coverStorageKey).catch((err) =>
        console.warn("Failed to delete cover from Cloudinary server-side:", err)
      );
    }
    setCoverImage(null);
    setCoverStorageKey(null);
  };

  // Add Tag
  const handleAddTag = (newTag: string) => {
    const trimmed = newTag.trim().replace(/^#/, "");
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      clearError("tags");
    }
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Save as Draft
  const handleSaveDraft = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      alert("Please enter a title for your story before saving as a draft.");
      return;
    }

    try {
      setIsSaving(true);
      setSaveStatusText("Saving draft...");

      const currentJson = editorRef.current?.getJSON() || contentJson || {};
      const currentHtml = editorRef.current?.getHTML() || contentHtml || "";

      const result = await saveOrPublishStory({
        postId,
        title: trimmedTitle,
        excerpt,
        coverImage,
        content: currentJson,
        contentHtml: currentHtml,
        tags,
        status: "draft",
      });

      if (result.success && result.postId) {
        setPostId(result.postId);
        setSaveStatusText("Draft saved");
        // Update URL query without full reload if it was a new draft
        if (!postId) {
          window.history.replaceState(null, "", `/new-story?draftId=${result.postId}`);
        }
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save draft.";
      console.error("Save draft error:", error);
      setSaveStatusText("Save failed");
      alert(message);
    } finally {
      setIsSaving(false);
    }
  };

  // Publish Post
  const handlePublish = async () => {
    const currentJson = editorRef.current?.getJSON() || contentJson || null;
    const currentHtml = editorRef.current?.getHTML() || contentHtml || "";
    const trimmedTitle = title.trim();
    const trimmedExcerpt = excerpt.trim();
    const validTags = tags.filter((t) => t.trim().length > 0);
    const isContentBlank = isContentEmpty(currentHtml, currentJson, editorRef.current);
    const isCoverBlank = !coverImage || !coverImage.trim();

    // Check all 5 required fields
    const missing: { field: string; label: string }[] = [];
    if (!trimmedTitle) missing.push({ field: "title", label: "Title" });
    if (isContentBlank) missing.push({ field: "content", label: "Content" });
    if (isCoverBlank) missing.push({ field: "coverImage", label: "Cover image" });
    if (!trimmedExcerpt) missing.push({ field: "excerpt", label: "Excerpt" });
    if (validTags.length === 0) missing.push({ field: "tags", label: "Tag" });

    if (missing.length > 0) {
      let msg = "";
      if (missing.length === 1) {
        if (missing[0].field === "title") msg = "Please enter a title for your article before publishing.";
        else if (missing[0].field === "content") msg = "Please add content to your article before publishing.";
        else if (missing[0].field === "coverImage") msg = "Please upload a cover image for your article before publishing.";
        else if (missing[0].field === "excerpt") msg = "Please provide an excerpt for your article before publishing.";
        else if (missing[0].field === "tags") msg = "Please add at least one tag for your article before publishing.";
      } else {
        const missingLabels = missing.map((m) => m.label).join(", ");
        msg = `The following fields are required to publish an article: ${missingLabels}. Please fill them in before publishing.`;
      }
      setErrorMessage(msg);
      setValidationErrors(missing.map((m) => m.field));
      setSaveStatusText("Publish failed: Missing required fields");
      alert(msg);
      return;
    }

    try {
      setIsPublishing(true);
      setSaveStatusText("Publishing story...");

      const result = await saveOrPublishStory({
        postId,
        title: trimmedTitle,
        excerpt: trimmedExcerpt,
        coverImage,
        content: currentJson,
        contentHtml: currentHtml,
        tags: validTags,
        status: "published",
      });

      if (result.success && result.slug) {
        setSaveStatusText("Published!");
        router.push(`/posts/${result.slug}`);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to publish story.";
      console.error("Publish error:", error);
      setSaveStatusText("Publish failed");
      setErrorMessage(message);
      alert(message);
      setIsPublishing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-body bg-background text-on-background">
      {/* Top Navbar */}
      <NewStoryNavbar
        isSaving={isSaving}
        isPublishing={isPublishing}
        saveStatusText={saveStatusText}
        onSave={handleSaveDraft}
        onPublish={handlePublish}
      />

      {/* Main Editor Layout */}
      <main className="flex-grow flex flex-col md:flex-row w-full max-w-[1280px] mx-auto">
        {/* Left/Center Canvas: TipTap Rich Editor */}
        <div className="flex-grow flex flex-col items-center pt-8 md:pt-12 pb-32 px-5 md:px-[64px] min-h-screen">
          {/* Validation Alert Banner */}
          {errorMessage && (
            <div className="w-full max-w-[720px] mb-6 p-4 rounded-sm bg-error/10 border border-error/30 text-error flex items-start justify-between gap-3 animate-fade-in">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-error shrink-0 mt-0.5">
                  error
                </span>
                <div className="flex flex-col gap-1">
                  <span className="font-headline font-semibold text-sm">
                    Cannot publish article
                  </span>
                  <p className="font-body text-xs leading-relaxed text-error/90 whitespace-pre-line">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setValidationErrors([]);
                }}
                className="text-error/70 hover:text-error transition-colors p-1 cursor-pointer"
                title="Dismiss"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          )}

          <TipTapEditor
            key={initialPost?.id || "new-story"}
            editorRef={editorRef}
            initialContent={initialPost?.content}
            contentHtml={initialPost?.contentHtml}
            title={title}
            onTitleChange={(newTitle) => {
              setTitle(newTitle);
              clearError("title");
            }}
            onContentChange={(json, html, isUserEdit) => {
              setContentJson(json);
              setContentHtml(html);
              if (isUserEdit) {
                setSaveStatusText("Unsaved changes");
                clearError("content");
              }
            }}
          />
        </div>

        {/* Right Sidebar: Post Settings */}
        <aside className="w-full md:w-[320px] lg:w-[380px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/60 p-6 md:p-8 flex flex-col gap-8">
          <h2 className="font-headline font-semibold text-[20px] text-primary border-b border-outline-variant/60 pb-3">
            Post Settings
          </h2>

          {/* Cover Image Upload & Preview */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="font-label text-label-md text-on-surface-variant uppercase tracking-widest text-[11px]">
                Cover Image
              </label>
              {validationErrors.includes("coverImage") && (
                <span className="text-[11px] font-label text-error font-medium">Required</span>
              )}
            </div>

            <input
              ref={coverInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleCoverUpload}
            />

            {coverImage ? (
              <div className="relative group w-full aspect-[16/9] rounded-sm overflow-hidden border border-outline-variant/60 bg-surface-container">
                <Image
                  src={coverImage}
                  alt="Post Cover"
                  fill
                  unoptimized={coverImage.startsWith("blob:") || coverImage.startsWith("data:")}
                  sizes="(max-width: 768px) 100vw, 380px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="bg-surface-container-lowest text-primary text-xs font-label px-3 py-1.5 rounded-sm hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="bg-error text-on-error text-xs font-label px-3 py-1.5 rounded-sm hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => coverInputRef.current?.click()}
                className={`w-full aspect-[16/9] bg-surface-container border ${
                  validationErrors.includes("coverImage")
                    ? "border-error bg-error/5"
                    : "border-dashed border-outline-variant hover:border-outline"
                } rounded-sm flex flex-col items-center justify-center cursor-pointer hover:bg-surface-container-high transition-colors group p-4`}
              >
                {isCoverUploading ? (
                  <div className="flex flex-col items-center gap-2 text-primary font-label text-xs">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span>Uploading to Cloudinary {coverUploadProgress}%</span>
                  </div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-outline group-hover:text-primary transition-colors mb-2 text-[28px]">
                      add_photo_alternate
                    </span>
                    <span className="font-label text-label-md text-outline group-hover:text-primary transition-colors">
                      Upload Cover Image
                    </span>
                    <span className="text-[11px] text-secondary mt-1 font-label">
                      Supports JPG, PNG, WEBP & GIF (Max 2MB)
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Tags Manager */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="font-label text-label-md text-on-surface-variant uppercase tracking-widest text-[11px]">
                Tags
              </label>
              {validationErrors.includes("tags") && (
                <span className="text-[11px] font-label text-error font-medium">Required</span>
              )}
            </div>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  handleAddTag(tagInput);
                }
              }}
              placeholder="Add tags, separated by commas"
              className={`w-full bg-surface-container-lowest border-b ${
                validationErrors.includes("tags") ? "border-error" : "border-outline-variant"
              } px-0 py-2 font-body text-[15px] text-primary focus:border-primary focus:outline-none placeholder-outline`}
            />

            {/* Active Tags */}
            <div className="flex flex-wrap gap-2 mt-1">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-surface-container px-3 py-1 rounded-full font-label text-xs text-on-surface-variant flex items-center gap-1.5 group hover:bg-surface-container-high transition-colors"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-outline group-hover:text-error transition-colors cursor-pointer"
                    title={`Remove ${tag}`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      close
                    </span>
                  </button>
                </span>
              ))}
            </div>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-[11px] font-label text-secondary w-full">Suggestions:</span>
              {PRESET_TAGS.filter((t) => !tags.includes(t)).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAddTag(preset)}
                  className="text-[11px] font-label text-secondary hover:text-primary bg-surface-container/50 hover:bg-surface-container px-2 py-0.5 rounded cursor-pointer transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Excerpt */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label className="font-label text-label-md text-on-surface-variant uppercase tracking-widest text-[11px]">
                Excerpt
              </label>
              <div className="flex items-center gap-2">
                {validationErrors.includes("excerpt") && (
                  <span className="text-[11px] font-label text-error font-medium">Required</span>
                )}
                <span
                  className={`font-label text-[11px] ${
                    excerpt.length > 200 ? "text-error font-bold" : "text-outline"
                  }`}
                >
                  {excerpt.length}/200
                </span>
              </div>
            </div>
            <textarea
              value={excerpt}
              onChange={(e) => {
                setExcerpt(e.target.value.slice(0, 250));
                clearError("excerpt");
              }}
              placeholder="Write a brief summary of your essay..."
              className={`w-full bg-surface-container-lowest border ${
                validationErrors.includes("excerpt") ? "border-error" : "border-outline-variant"
              } p-3 font-body text-[15px] text-primary focus:border-primary focus:outline-none placeholder-outline resize-none h-24 rounded-sm`}
            />
          </div>

          {/* Action Buttons */}
          <div className="mt-auto pt-6 flex flex-col gap-3 border-t border-outline-variant/60">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="w-full bg-surface-container-lowest text-primary hover:bg-surface-container border border-outline font-label text-label-md px-4 py-2.5 rounded-sm transition-colors cursor-pointer"
            >
              Preview Story
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={isPublishing || isSaving}
              className="w-full bg-primary text-on-primary hover:bg-surface-tint font-label text-label-md px-6 py-3 rounded-sm transition-colors duration-200 shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isPublishing ? "Publishing..." : "Publish"}
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSaving || isPublishing}
              className="w-full bg-surface-container-lowest text-primary hover:bg-surface-container border border-primary/40 hover:border-primary font-label text-label-md px-6 py-2.5 rounded-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Draft"}
            </button>
          </div>
        </aside>
      </main>

      {/* Reader Preview Modal */}
      <NewStoryPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={title}
        coverImage={coverImage}
        contentHtml={contentHtml}
        tags={tags}
        excerpt={excerpt}
        onPublish={() => {
          setIsPreviewOpen(false);
          handlePublish();
        }}
        isPublishing={isPublishing}
      />
    </div>
  );
}
