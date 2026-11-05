"use client";

import React, { useRef, useState, useEffect } from "react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

interface CropBox {
  x: number; // percentage 0 - 100
  y: number; // percentage 0 - 100
  w: number; // percentage 0 - 100
  h: number; // percentage 0 - 100
}

interface PendingCrop {
  file: File;
  rawBase64: string;
}

export type MediaAlignment = "align-center" | "align-left" | "align-right";
export type MediaSize = "size-small" | "size-medium" | "size-full";

// Extract YouTube video ID from various link formats
function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your content here...",
}: RichTextEditorProps) {
  const contentEditableRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isUpdatingFromProps = useRef<boolean>(false);

  // Crop Modal state
  const [pendingCrop, setPendingCrop] = useState<PendingCrop | null>(null);
  const [cropBox, setCropBox] = useState<CropBox>({ x: 10, y: 10, w: 80, h: 80 });
  const [imageAlignment, setImageAlignment] = useState<MediaAlignment>("align-center");
  const [imageSize, setImageSize] = useState<MediaSize>("size-full");
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Dragging state for crop box
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const [draggingMode, setDraggingMode] = useState<string | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number; box: CropBox }>({
    clientX: 0,
    clientY: 0,
    box: { x: 10, y: 10, w: 80, h: 80 },
  });

  // YouTube Embed Modal state
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [videoAlignment, setVideoAlignment] = useState<MediaAlignment>("align-center");
  const [videoSize, setVideoSize] = useState<MediaSize>("size-full");
  const [videoError, setVideoError] = useState<string>("");

  // Saved caret Range when user triggers an upload / embed action
  const savedSelectionRange = useRef<Range | null>(null);

  // Helper to save current cursor position if inside THIS editor
  const saveCurrentSelection = () => {
    try {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || !contentEditableRef.current) return;
      const range = sel.getRangeAt(0);
      if (contentEditableRef.current.contains(range.commonAncestorContainer)) {
        savedSelectionRange.current = range.cloneRange();
      }
    } catch (e) {
      console.warn("Could not save selection range", e);
    }
  };

  // Helper: Insert an element node at the saved cursor position (or append if none)
  const insertNodeAtCursor = (node: Node) => {
    if (!contentEditableRef.current) return;
    const editor = contentEditableRef.current;

    let inserted = false;
    if (savedSelectionRange.current) {
      try {
        const range = savedSelectionRange.current;
        // Verify range is still connected to our editor DOM
        if (editor.contains(range.commonAncestorContainer)) {
          range.deleteContents();
          range.insertNode(node);
          inserted = true;
        }
      } catch (e) {
        console.warn("Could not insert node at saved range", e);
      }
      savedSelectionRange.current = null;
    }

    if (!inserted) {
      // Fallback: If no previous cursor or range invalid, append to bottom
      editor.appendChild(node);
    }
  };

  // Track whether we just did a local DOM insert so we can skip the
  // prop-sync useEffect for that render cycle (prevents cross-section contamination).
  const justInsertedLocally = useRef<boolean>(false);

  // Sync value to contentEditable safely — but skip the frame right after a
  // local insert so we don't overwrite the DOM we just built.
  useEffect(() => {
    if (justInsertedLocally.current) {
      justInsertedLocally.current = false;
      return;
    }
    if (contentEditableRef.current && contentEditableRef.current.innerHTML !== value) {
      isUpdatingFromProps.current = true;
      contentEditableRef.current.innerHTML = value || "";
      isUpdatingFromProps.current = false;
    }
  }, [value]);

  const handleInput = () => {
    if (isUpdatingFromProps.current) return;
    if (contentEditableRef.current) {
      onChange(contentEditableRef.current.innerHTML);
    }
  };

  // Helper: Place caret directly after a node
  const placeCursorAfter = (node: Node, container: HTMLElement) => {
    try {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.setStartAfter(node);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      container.focus();
    } catch (e) {
      console.warn("Could not set cursor after node", e);
    }
  };

  // Native click listener on the editor — works reliably even inside
  // contenteditable="false" child blocks where React's synthetic onClick can miss.
  useEffect(() => {
    const editor = contentEditableRef.current;
    if (!editor) return;

    // Helper: should this sibling node be removed as blank space?
    const isBlankNode = (node: Node): boolean => {
      if (node.nodeType === Node.TEXT_NODE) {
        // Whitespace-only text nodes
        return (node.textContent ?? "").trim() === "";
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        const tag = el.tagName.toUpperCase();
        if (tag === "BR") return true;
        if (tag === "P" || tag === "DIV") {
          const text = el.textContent?.trim() ?? "";
          const html = el.innerHTML.toLowerCase().trim();
          return text === "" && (html === "" || html === "<br>" || html === "<br/>" || html === "<div><br></div>" || html === "<p><br></p>");
        }
      }
      return false;
    };

    // Remove a run of blank sibling nodes in one direction
    const removeBlankSiblings = (startNode: Node | null, dir: "next" | "prev") => {
      let cur = startNode;
      while (cur) {
        if (!isBlankNode(cur)) break;
        const sibling = dir === "next" ? cur.nextSibling : cur.previousSibling;
        cur.parentNode?.removeChild(cur);
        cur = sibling;
      }
    };

    const onDeleteClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.classList.contains("media-delete-btn")) return;
      e.preventDefault();
      e.stopPropagation();

      const wrap = target.closest(".media-embed-wrap");
      if (!wrap) return;

      // Remove ALL adjacent blank nodes (text nodes, <br>, empty <p>, empty <div>)
      // after AND before wrap using nextSibling/previousSibling
      removeBlankSiblings(wrap.nextSibling, "next");
      removeBlankSiblings(wrap.previousSibling, "prev");

      const parent = wrap.parentElement;
      wrap.remove();

      // If the parent container itself became completely empty, clean it up or ensure cursor validity
      if (parent && parent !== editor && parent.innerHTML.trim() === "") {
        parent.remove();
      }

      // Sync DOM → React state and force an update event
      onChange(editor.innerHTML);
    };

    editor.addEventListener("click", onDeleteClick);
    return () => editor.removeEventListener("click", onDeleteClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onChange]);

  const executeCmd = (command: string, arg: string | undefined = undefined) => {
    document.execCommand(command, false, arg);
    handleInput();
  };

  const handleInsertLink = () => {
    const url = prompt("Enter URL:", "https://");
    if (!url) return;
    executeCmd("createLink", url);
  };

  const handleHeadingChange = (tag: string) => {
    if (tag === "p") {
      executeCmd("formatBlock", "<p>");
    } else {
      executeCmd("formatBlock", `<${tag}>`);
    }
  };

  // Step 1: User selects an image or gif file
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if file is an animated GIF
    const isGif =
      file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");

    if (isGif) {
      // GIF files bypass canvas crop and use direct FormData upload (handles large multi-frame files cleanly)
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/cms/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Server error (${res.status})`);
        }

        const uploadData = await res.json();
        const imageUrl = uploadData.url;
        if (!imageUrl) throw new Error("Server tidak mengembalikan URL gambar.");

        if (contentEditableRef.current) {
          const wrapper = document.createElement("div");
          wrapper.innerHTML =
            `<div class="media-embed-wrap align-center size-full" contenteditable="false">` +
            `<button class="media-delete-btn" title="Delete image">✕</button>` +
            `<img src="${imageUrl}" alt="Case study visual" class="rounded-xl object-contain bg-[#f5f5f5]" />` +
            `</div>`;
          const embedNode = wrapper.firstChild as Node;
          justInsertedLocally.current = true;
          insertNodeAtCursor(embedNode);
          placeCursorAfter(embedNode, contentEditableRef.current);
          handleInput();
        }
      } catch (err: any) {
        console.error("Failed to upload GIF", err);
        alert(`Gagal mengupload GIF: ${err.message || "Silakan coba lagi."}`);
      } finally {
        setIsUploading(false);
      }
      e.target.value = "";
      return;
    }

    // Static images open the interactive crop modal
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setPendingCrop({
          file,
          rawBase64: result,
        });
        setCropBox({ x: 10, y: 10, w: 80, h: 80 });
        setImageAlignment("align-center");
        setImageSize("size-full");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Crop Pointer handlers
  const handlePointerDown = (mode: string, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingMode(mode);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      box: { ...cropBox },
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingMode || !cropContainerRef.current) return;

    const rect = cropContainerRef.current.getBoundingClientRect();
    const dxPercent = ((e.clientX - dragStartRef.current.clientX) / rect.width) * 100;
    const dyPercent = ((e.clientY - dragStartRef.current.clientY) / rect.height) * 100;
    const start = dragStartRef.current.box;

    if (draggingMode === "move") {
      const newX = Math.min(Math.max(0, start.x + dxPercent), 100 - start.w);
      const newY = Math.min(Math.max(0, start.y + dyPercent), 100 - start.h);
      setCropBox((prev) => ({ ...prev, x: newX, y: newY }));
    } else if (draggingMode === "se") {
      const newW = Math.min(Math.max(15, start.w + dxPercent), 100 - start.x);
      const newH = Math.min(Math.max(15, start.h + dyPercent), 100 - start.y);
      setCropBox((prev) => ({ ...prev, w: newW, h: newH }));
    } else if (draggingMode === "sw") {
      const maxLeft = start.x + start.w - 15;
      const newX = Math.min(Math.max(0, start.x + dxPercent), maxLeft);
      const newW = start.x + start.w - newX;
      const newH = Math.min(Math.max(15, start.h + dyPercent), 100 - start.y);
      setCropBox((prev) => ({ ...prev, x: newX, w: newW, h: newH }));
    } else if (draggingMode === "ne") {
      const newW = Math.min(Math.max(15, start.w + dxPercent), 100 - start.x);
      const maxTop = start.y + start.h - 15;
      const newY = Math.min(Math.max(0, start.y + dyPercent), maxTop);
      const newH = start.y + start.h - newY;
      setCropBox((prev) => ({ ...prev, y: newY, w: newW, h: newH }));
    } else if (draggingMode === "nw") {
      const maxLeft = start.x + start.w - 15;
      const newX = Math.min(Math.max(0, start.x + dxPercent), maxLeft);
      const newW = start.x + start.w - newX;
      const maxTop = start.y + start.h - 15;
      const newY = Math.min(Math.max(0, start.y + dyPercent), maxTop);
      const newH = start.y + start.h - newY;
      setCropBox((prev) => ({ ...prev, x: newX, y: newY, w: newW, h: newH }));
    }
  };

  const handlePointerUp = () => {
    setDraggingMode(null);
  };

  // Perform Image Crop, Upload & Insert
  const handleUploadAndInsert = async () => {
    if (!pendingCrop) return;
    setIsUploading(true);

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const srcX = (cropBox.x / 100) * img.naturalWidth;
        const srcY = (cropBox.y / 100) * img.naturalHeight;
        const srcW = (cropBox.w / 100) * img.naturalWidth;
        const srcH = (cropBox.h / 100) * img.naturalHeight;

        canvas.width = srcW;
        canvas.height = srcH;

        ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);
        const croppedBase64 = canvas.toDataURL("image/png", 0.95);

        const res = await fetch("/api/cms/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: croppedBase64,
            filename: pendingCrop.file.name,
          }),
        });

        const uploadData = await res.json();
        const imageUrl = uploadData.url || croppedBase64;

        if (contentEditableRef.current) {
          // Insert directly into THIS editor's DOM node — no global selection/execCommand
          // so the image can never land in a different section's editor.
          const wrapper = document.createElement("div");
          // No whitespace between siblings → prevents stray text-node remnants
          wrapper.innerHTML =
            `<div class="media-embed-wrap ${imageAlignment} ${imageSize}" contenteditable="false">` +
            `<button class="media-delete-btn" title="Delete image">✕</button>` +
            `<img src="${imageUrl}" alt="Case study visual" class="rounded-xl object-contain bg-[#f5f5f5]" />` +
            `</div>`;
          const embedNode = wrapper.firstChild as Node;
          justInsertedLocally.current = true;
          insertNodeAtCursor(embedNode);
          // Place cursor after the embed so the user can keep typing
          placeCursorAfter(embedNode, contentEditableRef.current);
          handleInput();
        }

        setIsUploading(false);
        setPendingCrop(null);
      };

      img.src = pendingCrop.rawBase64;
    } catch (err) {
      console.error(err);
      setIsUploading(false);
      alert("Failed to upload image. Please try again.");
    }
  };

  // Insert YouTube Embed
  const handleInsertYouTube = () => {
    setVideoError("");
    const videoId = extractYouTubeId(videoUrl.trim());
    if (!videoId) {
      setVideoError("Format link YouTube tidak valid. Contoh link: https://www.youtube.com/watch?v=... atau https://youtu.be/...");
      return;
    }

    if (contentEditableRef.current) {
      // Direct DOM insert — same approach as image, avoids cross-section contamination
      const wrapper = document.createElement("div");
      // No whitespace between siblings → prevents stray text-node remnants
      wrapper.innerHTML =
        `<div class="media-embed-wrap ${videoAlignment} ${videoSize}" contenteditable="false">` +
        `<button class="media-delete-btn" title="Delete video">✕</button>` +
        `<div class="video-container">` +
        `<iframe src="https://www.youtube-nocookie.com/embed/${videoId}" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>` +
        `</div>` +
        `</div>`;
      const embedNode = wrapper.firstChild as Node;
      justInsertedLocally.current = true;
      insertNodeAtCursor(embedNode);
      // Place cursor after the embed so the user can keep typing
      placeCursorAfter(embedNode, contentEditableRef.current);
      handleInput();
    }

    setShowVideoModal(false);
    setVideoUrl("");
    setVideoError("");
  };

  return (
    <div className="space-y-3">
      {/* Visual Rich Text Action Toolbar */}
      <div className="overflow-hidden rounded-md border border-black/15 bg-white transition focus-within:border-black">
        <div className="flex flex-wrap items-center gap-1 border-b border-black/8 bg-neutral-50/90 px-2.5 py-1.5 text-xs text-neutral-700">
          {/* Undo (Ctrl+Z) */}
          <button
            type="button"
            onClick={() => executeCmd("undo")}
            title="Undo (Ctrl+Z)"
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-black/8 text-neutral-700 transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="1 4 1 10 7 10" />
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
          </button>

          {/* Redo (Ctrl+Y) */}
          <button
            type="button"
            onClick={() => executeCmd("redo")}
            title="Redo (Ctrl+Y)"
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-black/8 text-neutral-700 transition"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>

          <span className="h-4 w-px bg-black/10 mx-1" />

          {/* Heading 1 - 5 Selector */}
          <select
            defaultValue="p"
            onChange={(e) => {
              handleHeadingChange(e.target.value);
              e.target.value = "p";
            }}
            className="h-7 rounded border border-black/10 bg-white px-2 text-[11px] font-semibold text-neutral-800 transition hover:border-black/30 focus:outline-none"
            title="Format Text as Heading 1-5 or Paragraph"
          >
            <option value="p">Paragraph</option>
            <option value="h1">Heading 1 (H1)</option>
            <option value="h2">Heading 2 (H2)</option>
            <option value="h3">Heading 3 (H3)</option>
            <option value="h4">Heading 4 (H4)</option>
            <option value="h5">Heading 5 (H5)</option>
          </select>

          <span className="h-4 w-px bg-black/10 mx-1" />

          {/* Bold */}
          <button
            type="button"
            onClick={() => executeCmd("bold")}
            title="Bold"
            className="flex h-7 w-7 items-center justify-center rounded font-bold hover:bg-black/8"
          >
            B
          </button>

          {/* Italic */}
          <button
            type="button"
            onClick={() => executeCmd("italic")}
            title="Italic"
            className="flex h-7 w-7 items-center justify-center rounded italic font-serif hover:bg-black/8"
          >
            I
          </button>

          <span className="h-4 w-px bg-black/10 mx-1" />

          {/* Bullet List */}
          <button
            type="button"
            onClick={() => executeCmd("insertUnorderedList")}
            title="Bullet List"
            className="flex h-7 px-2 items-center gap-1 rounded hover:bg-black/8"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <circle cx="4" cy="6" r="1.5" fill="currentColor" />
              <circle cx="4" cy="12" r="1.5" fill="currentColor" />
              <circle cx="4" cy="18" r="1.5" fill="currentColor" />
            </svg>
            <span className="text-[11px] font-medium">Bullet</span>
          </button>

          {/* Numbered List */}
          <button
            type="button"
            onClick={() => executeCmd("insertOrderedList")}
            title="Numbered List"
            className="flex h-7 px-2 items-center gap-1 rounded hover:bg-black/8"
          >
            <span className="font-mono text-xs font-bold">1.</span>
            <span className="text-[11px] font-medium">Number</span>
          </button>

          <span className="h-4 w-px bg-black/10 mx-1" />

          {/* Add Link */}
          <button
            type="button"
            onClick={handleInsertLink}
            title="Add Link"
            className="flex h-7 px-2 items-center gap-1 rounded hover:bg-black/8"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span className="text-[11px] font-medium">Link</span>
          </button>

          {/* Upload Image / GIF Button */}
          <button
            type="button"
            onMouseDown={saveCurrentSelection}
            onClick={() => fileInputRef.current?.click()}
            title="Upload image or animated GIF"
            className="flex h-7 px-2.5 items-center gap-1.5 rounded bg-neutral-900 hover:bg-neutral-800 text-white font-medium shadow-2xs"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span className="text-[11px]">{isUploading ? "Uploading..." : "Image / GIF"}</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*,.gif"
            className="hidden"
            onChange={handleFileSelect}
          />

          {/* YouTube Embed Button */}
          <button
            type="button"
            onMouseDown={saveCurrentSelection}
            onClick={() => {
              setVideoUrl("");
              setVideoError("");
              setShowVideoModal(true);
            }}
            title="Embed YouTube Video"
            className="flex h-7 px-2.5 items-center gap-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-medium shadow-2xs"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
            <span className="text-[11px]">YouTube</span>
          </button>
        </div>

        {/* WYSIWYG Content Area */}
        <div
          ref={contentEditableRef}
          contentEditable
          onInput={handleInput}
          data-placeholder={placeholder}
          className="cms-editor-content min-h-[160px] p-4 text-xs leading-relaxed text-neutral-800 focus:outline-none [&:empty]:before:text-neutral-400 [&:empty]:before:content-[attr(data-placeholder)] [&_p]:max-w-none [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-neutral-900 [&_h1]:my-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-neutral-900 [&_h2]:my-2.5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-neutral-900 [&_h3]:my-2 [&_h4]:text-base [&_h4]:font-semibold [&_h4]:text-neutral-800 [&_h4]:my-1.5 [&_h5]:text-sm [&_h5]:font-semibold [&_h5]:text-neutral-800 [&_h5]:my-1 [&_img]:rounded-xl [&_img]:border [&_img]:border-black/10 [&_img]:bg-[#f5f5f5] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline"
        />
      </div>

      {/* YouTube Embed Modal */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-black/10 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </span>
                <h3 className="text-sm font-bold text-neutral-900">Embed YouTube Video</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                className="text-neutral-400 hover:text-black font-semibold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* URL Input */}
              <div>
                <label className="text-xs font-semibold text-neutral-700">
                  YouTube Video URL
                </label>
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (videoError) setVideoError("");
                  }}
                  placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                  className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-xs text-neutral-900 transition focus:border-black focus:outline-none"
                />
                {videoError && (
                  <p className="mt-1.5 text-[11px] text-rose-600 font-medium">{videoError}</p>
                )}
              </div>

              {/* Position Alignment Options */}
              <div>
                <label className="text-xs font-semibold text-neutral-700">
                  Posisi Video (Alignment)
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { label: "Rata Kiri", value: "align-left" as MediaAlignment, icon: "M3 6h18M3 12h12M3 18h8" },
                    { label: "Tengah (Center)", value: "align-center" as MediaAlignment, icon: "M3 6h18M6 12h12M8 18h8" },
                    { label: "Rata Kanan", value: "align-right" as MediaAlignment, icon: "M3 6h18M9 12h12M13 18h8" },
                  ].map((align) => (
                    <button
                      key={align.value}
                      type="button"
                      onClick={() => setVideoAlignment(align.value)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition ${
                        videoAlignment === align.value
                          ? "border-black bg-neutral-900 text-white"
                          : "border-black/10 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d={align.icon} />
                      </svg>
                      <span>{align.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Options */}
              <div>
                <label className="text-xs font-semibold text-neutral-700">
                  Ukuran Lebar Video (Size)
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { label: "Small (480px)", value: "size-small" as MediaSize },
                    { label: "Medium (720px)", value: "size-medium" as MediaSize },
                    { label: "Full Width (100%)", value: "size-full" as MediaSize },
                  ].map((size) => (
                    <button
                      key={size.value}
                      type="button"
                      onClick={() => setVideoSize(size.value)}
                      className={`rounded-lg border py-2 text-xs font-medium text-center transition ${
                        videoSize === size.value
                          ? "border-black bg-neutral-900 text-white"
                          : "border-black/10 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      {size.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/8">
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                className="rounded-lg border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleInsertYouTube}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-rose-700"
              >
                Embed Video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Crop Menu (adjust size & crop sides) */}
      {pendingCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl rounded-xl border border-black/10 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">Adjust, Crop & Position Image</h3>
                <p className="text-xs text-neutral-500">
                  Geser kotak crop, atur ukuran, dan tentukan posisi gambar di dalam teks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingCrop(null)}
                className="text-neutral-400 hover:text-black font-semibold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Interactive Crop Canvas Viewport */}
            <div
              ref={cropContainerRef}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="relative mx-auto flex h-[300px] w-full select-none items-center justify-center overflow-hidden rounded-lg bg-neutral-900 p-2"
            >
              {/* Target Image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingCrop.rawBase64}
                alt="Source preview"
                className="max-h-full max-w-full object-contain pointer-events-none"
              />

              {/* Dark Overlay around Crop Box */}
              <div className="absolute inset-0 pointer-events-none bg-black/45" />

              {/* Active Adjustable Crop Box */}
              <div
                style={{
                  left: `${cropBox.x}%`,
                  top: `${cropBox.y}%`,
                  width: `${cropBox.w}%`,
                  height: `${cropBox.h}%`,
                }}
                onPointerDown={(e) => handlePointerDown("move", e)}
                className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
              >
                {/* Rule of Thirds Grid Lines */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-white" />
                  <div className="border-r border-white" />
                  <div />
                </div>

                {/* Resize Corners */}
                <div
                  onPointerDown={(e) => handlePointerDown("nw", e)}
                  className="absolute -top-1.5 -left-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-neutral-900"
                />
                <div
                  onPointerDown={(e) => handlePointerDown("ne", e)}
                  className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-white bg-neutral-900"
                />
                <div
                  onPointerDown={(e) => handlePointerDown("sw", e)}
                  className="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-full border-2 border-white bg-neutral-900"
                />
                <div
                  onPointerDown={(e) => handlePointerDown("se", e)}
                  className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-full border-2 border-white bg-neutral-900"
                />
              </div>
            </div>

            {/* Quick Ratio Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-500">Preset Ratio:</span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: "Freeform", w: 80, h: 80 },
                  { label: "16:9", w: 80, h: 45 },
                  { label: "4:3", w: 70, h: 52 },
                  { label: "1:1", w: 60, h: 60 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setCropBox({
                        x: Math.max(0, (100 - preset.w) / 2),
                        y: Math.max(0, (100 - preset.h) / 2),
                        w: preset.w,
                        h: preset.h,
                      })
                    }
                    className="rounded border border-black/10 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Position & Size Configuration */}
            <div className="grid grid-cols-2 gap-3 border-t border-black/8 pt-3">
              <div>
                <label className="text-xs font-semibold text-neutral-700">Posisi Gambar</label>
                <div className="mt-1 flex items-center gap-1">
                  {[
                    { label: "Kiri", value: "align-left" as MediaAlignment },
                    { label: "Tengah", value: "align-center" as MediaAlignment },
                    { label: "Kanan", value: "align-right" as MediaAlignment },
                  ].map((align) => (
                    <button
                      key={align.value}
                      type="button"
                      onClick={() => setImageAlignment(align.value)}
                      className={`flex-1 rounded border py-1.5 text-[11px] font-medium transition ${
                        imageAlignment === align.value
                          ? "border-black bg-neutral-900 text-white"
                          : "border-black/10 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      {align.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-neutral-700">Ukuran Gambar</label>
                <div className="mt-1 flex items-center gap-1">
                  {[
                    { label: "Small", value: "size-small" as MediaSize },
                    { label: "Medium", value: "size-medium" as MediaSize },
                    { label: "Full", value: "size-full" as MediaSize },
                  ].map((size) => (
                    <button
                      key={size.value}
                      type="button"
                      onClick={() => setImageSize(size.value)}
                      className={`flex-1 rounded border py-1.5 text-[11px] font-medium transition ${
                        imageSize === size.value
                          ? "border-black bg-neutral-900 text-white"
                          : "border-black/10 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      {size.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/8">
              <button
                type="button"
                onClick={() => setPendingCrop(null)}
                className="rounded-lg border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={handleUploadAndInsert}
                className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-neutral-800 disabled:opacity-50"
              >
                {isUploading ? "Uploading..." : "Upload & Insert Image"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
