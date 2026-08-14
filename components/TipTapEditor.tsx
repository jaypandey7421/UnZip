"use client";

import { useEditor, EditorContent, JSONContent, Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import { TextStyle } from "@tiptap/extension-text-style";
import { useState, useRef, useEffect } from "react";
import { uploadToCloudinaryClient, MAX_FILE_SIZE_BYTES } from "../lib/cloudinaryClient";

export function resolveInitialContent(
  content?: JSONContent | string | null,
  contentHtml?: string | null
): JSONContent | string {
  // 1. If content is already a valid TipTap JSON document object
  if (content && typeof content === "object") {
    if (content.type === "doc" && Array.isArray(content.content) && content.content.length > 0) {
      return content;
    }
  }

  // 2. If content is a string
  if (typeof content === "string") {
    const trimmed = content.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && parsed.type === "doc" && Array.isArray(parsed.content)) {
          return parsed;
        }
      } catch {
        // Not valid JSON, continue
      }
    }
    if (trimmed.length > 0 && trimmed !== "{}") {
      return trimmed;
    }
  }

  // 3. Fallback to cached contentHtml if JSON content was empty/null/{}
  if (contentHtml && typeof contentHtml === "string" && contentHtml.trim().length > 0) {
    return contentHtml.trim();
  }

  return "";
}

interface TipTapEditorProps {
  initialContent?: JSONContent | string | null;
  contentHtml?: string | null;
  title: string;
  onTitleChange: (title: string) => void;
  onContentChange: (json: JSONContent, html: string, isUserEdit?: boolean) => void;
  editorRef?: React.MutableRefObject<Editor | null>;
}

export default function TipTapEditor({
  initialContent,
  contentHtml,
  title,
  onTitleChange,
  onContentChange,
  editorRef,
}: TipTapEditorProps) {
  const [isParagraphMenuOpen, setIsParagraphMenuOpen] = useState(false);
  const [isAlignMenuOpen, setIsAlignMenuOpen] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const initialContentRef = useRef<JSONContent | string>(
    resolveInitialContent(initialContent, contentHtml)
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextStyle,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          class: "text-primary underline font-medium hover:opacity-80 transition-opacity",
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: "w-full max-h-[600px] object-cover rounded-sm my-6 border border-outline-variant/30",
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder: "Start your essay here...",
        emptyEditorClass: "is-editor-empty before:text-outline before:content-[attr(data-placeholder)] before:float-left before:pointer-events-none before:h-0",
      }),
    ],
    content: initialContentRef.current || "",
    editorProps: {
      attributes: {
        class:
          "w-full min-h-[450px] bg-transparent border-none text-[18px] font-body text-primary leading-[1.8] focus:outline-none focus:ring-0 pt-4",
      },
    },
    onCreate: ({ editor }) => {
      onContentChange(editor.getJSON(), editor.getHTML(), false);
    },
    onUpdate: ({ editor }) => {
      onContentChange(editor.getJSON(), editor.getHTML(), true);
    },
  });

  // Attach editor instance to parent ref for synchronous access
  useEffect(() => {
    if (editorRef) {
      editorRef.current = editor;
    }
  }, [editor, editorRef]);

  // Handle client-side Cloudinary inline image/GIF upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      alert("Image size exceeds the 2MB limit. Please upload an image under 2MB.");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    try {
      setIsUploadingImage(true);
      setUploadProgress(0);

      const result = await uploadToCloudinaryClient(
        file,
        "unzip_inline_media",
        (progress) => setUploadProgress(progress)
      );

      const uploadedUrl = result.secure_url || result.url;
      editor
        .chain()
        .focus()
        .setImage({ src: uploadedUrl, alt: file.name.replace(/\.[^/.]+$/, "") })
        .run();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to upload image to Cloudinary.";
      console.error("Inline image upload failed:", err);
      alert(message);
    } finally {
      setIsUploadingImage(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSetLink = () => {
    if (!editor) return;
    if (linkUrl.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      let finalUrl = linkUrl.trim();
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = `https://${finalUrl}`;
      }
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: finalUrl })
        .run();
    }
    setShowLinkModal(false);
    setLinkUrl("");
  };

  const getCurrentBlockName = () => {
    if (!editor) return "Paragraph";
    if (editor.isActive("heading", { level: 1 })) return "Heading 1";
    if (editor.isActive("heading", { level: 2 })) return "Heading 2";
    if (editor.isActive("heading", { level: 3 })) return "Heading 3";
    if (editor.isActive("blockquote")) return "Quote";
    if (editor.isActive("codeBlock")) return "Code Block";
    return "Paragraph";
  };

  // Word count & read time calculations
  const textContent = editor?.getText() || "";
  const wordCount = textContent.trim().split(/\s+/).filter(Boolean).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="w-full max-w-[720px] flex flex-col gap-6">
      {/* Hidden file input for inline Cloudinary image uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* Sticky Formatting Toolbar */}
      <div className="sticky top-[68px] z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60 px-0 py-2 mb-4 flex items-center gap-1 overflow-x-auto w-full">
        {/* Text formatting group */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("bold")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Bold (Ctrl+B)"
          >
            <span className="material-symbols-outlined text-[20px] font-bold">
              format_bold
            </span>
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("italic")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Italic (Ctrl+I)"
          >
            <span className="material-symbols-outlined text-[20px]">
              format_italic
            </span>
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("underline")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Underline (Ctrl+U)"
          >
            <span className="material-symbols-outlined text-[20px]">
              format_underlined
            </span>
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("strike")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Strikethrough"
          >
            <span className="material-symbols-outlined text-[20px]">
              strikethrough_s
            </span>
          </button>
        </div>

        <div className="w-px h-5 bg-outline-variant/60 mx-1.5 shrink-0" />

        {/* Paragraph & Headings dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsParagraphMenuOpen(!isParagraphMenuOpen);
              setIsAlignMenuOpen(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-sm hover:bg-surface-container cursor-pointer transition-colors"
          >
            <span className="font-headline text-label-md text-on-surface-variant">
              {getCurrentBlockName()}
            </span>
            <span className="material-symbols-outlined text-[18px] text-outline">
              expand_more
            </span>
          </button>

          {isParagraphMenuOpen && (
            <div className="absolute left-0 top-9 w-44 bg-surface-container-lowest border border-outline-variant shadow-lg rounded-sm py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().setParagraph().run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm hover:bg-surface-container transition-colors ${
                  editor?.isActive("paragraph") ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Paragraph
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleHeading({ level: 1 }).run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-base font-headline hover:bg-surface-container transition-colors ${
                  editor?.isActive("heading", { level: 1 }) ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Heading 1
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleHeading({ level: 2 }).run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm font-headline hover:bg-surface-container transition-colors ${
                  editor?.isActive("heading", { level: 2 }) ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Heading 2
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleHeading({ level: 3 }).run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-xs font-headline hover:bg-surface-container transition-colors ${
                  editor?.isActive("heading", { level: 3 }) ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Heading 3
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleBlockquote().run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm italic hover:bg-surface-container transition-colors ${
                  editor?.isActive("blockquote") ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Quote
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().toggleCodeBlock().run();
                  setIsParagraphMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-surface-container transition-colors ${
                  editor?.isActive("codeBlock") ? "font-bold text-primary" : "text-secondary"
                }`}
              >
                Code Block
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-outline-variant/60 mx-1.5 shrink-0" />

        {/* List group */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("bulletList")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Bulleted List"
          >
            <span className="material-symbols-outlined text-[20px]">
              format_list_bulleted
            </span>
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("orderedList")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Numbered List"
          >
            <span className="material-symbols-outlined text-[20px]">
              format_list_numbered
            </span>
          </button>
        </div>

        <div className="w-px h-5 bg-outline-variant/60 mx-1.5 shrink-0" />

        {/* Alignment group */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsAlignMenuOpen(!isAlignMenuOpen);
              setIsParagraphMenuOpen(false);
            }}
            className="flex items-center gap-1 px-2 py-1 rounded-sm hover:bg-surface-container cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[20px] text-on-surface">
              {editor?.isActive({ textAlign: "center" })
                ? "format_align_center"
                : editor?.isActive({ textAlign: "right" })
                ? "format_align_right"
                : "format_align_left"}
            </span>
            <span className="material-symbols-outlined text-[18px] text-outline">
              expand_more
            </span>
          </button>

          {isAlignMenuOpen && (
            <div className="absolute left-0 top-9 w-32 bg-surface-container-lowest border border-outline-variant shadow-lg rounded-sm py-1 z-50 flex flex-col">
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().setTextAlign("left").run();
                  setIsAlignMenuOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-surface-container text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">
                  format_align_left
                </span>
                Left
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().setTextAlign("center").run();
                  setIsAlignMenuOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-surface-container text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">
                  format_align_center
                </span>
                Center
              </button>
              <button
                type="button"
                onClick={() => {
                  editor?.chain().focus().setTextAlign("right").run();
                  setIsAlignMenuOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-surface-container text-secondary hover:text-primary"
              >
                <span className="material-symbols-outlined text-[18px]">
                  format_align_right
                </span>
                Right
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-outline-variant/60 mx-1.5 shrink-0" />

        {/* Action group: Link, Code, Image/GIF */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              const previousUrl = editor?.getAttributes("link").href;
              setLinkUrl(previousUrl || "");
              setShowLinkModal(true);
            }}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("link")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Insert Link"
          >
            <span className="material-symbols-outlined text-[20px]">link</span>
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleCode().run()}
            className={`w-8 h-8 flex items-center justify-center rounded-sm transition-colors cursor-pointer ${
              editor?.isActive("code")
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:bg-surface-container"
            }`}
            title="Inline Code"
          >
            <span className="material-symbols-outlined text-[20px]">code</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingImage}
            className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-surface-container transition-colors text-on-surface-variant cursor-pointer disabled:opacity-50"
            title="Upload Image/GIF (Cloudinary)"
          >
            {isUploadingImage ? (
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="material-symbols-outlined text-[20px]">image</span>
            )}
          </button>
        </div>

        {/* Upload progress indicator */}
        {isUploadingImage && (
          <div className="flex items-center gap-2 ml-auto text-xs text-primary font-label">
            <span>Uploading {uploadProgress}%</span>
            <div className="w-16 h-1.5 bg-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Link Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-sm max-w-md w-full shadow-xl">
            <h3 className="font-headline font-semibold text-lg text-primary mb-3">
              Insert Link
            </h3>
            <input
              type="url"
              placeholder="https://example.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full bg-surface-container border border-outline-variant px-3 py-2 text-sm text-primary rounded-sm focus:border-primary focus:outline-none mb-4"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSetLink();
                }
              }}
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 text-xs font-label text-secondary hover:text-primary transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {editor?.isActive("link") && (
                <button
                  type="button"
                  onClick={() => {
                    editor?.chain().focus().unsetLink().run();
                    setShowLinkModal(false);
                  }}
                  className="px-4 py-2 text-xs font-label text-error hover:opacity-80 transition-opacity cursor-pointer"
                >
                  Remove Link
                </button>
              )}
              <button
                type="button"
                onClick={handleSetLink}
                className="px-5 py-2 text-xs font-label bg-primary text-on-primary rounded-sm hover:bg-surface-tint transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Story Title Input */}
      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="w-full bg-transparent border-none text-[42px] md:text-[56px] lg:text-[64px] font-display font-bold text-primary placeholder-outline leading-[1.1] tracking-[-0.02em] px-0 focus:ring-0 focus:outline-none"
      />

      {/* TipTap Rich Editor Canvas */}
      <div className="tiptap-wrapper">
        <EditorContent editor={editor} />
      </div>

      {/* Editor Footer stats */}
      <div className="flex items-center justify-between pt-6 border-t border-outline-variant/30 text-xs font-label text-secondary">
        <span>
          {wordCount} words • {readTime} min read
        </span>
        <span className="italic">Rich prose formatted with TipTap</span>
      </div>
    </div>
  );
}
