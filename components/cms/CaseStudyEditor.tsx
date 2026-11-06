"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import type { CaseStudy, CaseStudySection } from "@/types/case-study";
import RichTextEditor from "./RichTextEditor";

interface CaseStudyEditorProps {
  initialData: CaseStudy;
}

// Helper: Ubah title menjadi ID/slug otomatis
function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Hapus karakter spesial
    .replace(/[\s_-]+/g, "-")  // Ganti spasi/underscore dengan dash
    .replace(/^-+|-+$/g, "");  // Trim dash awal/akhir
}

export default function CaseStudyEditor({ initialData }: CaseStudyEditorProps) {
  const [data, setData] = useState<CaseStudy>(initialData);

  // Sync state if initialData changes (or on fresh navigation)
  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  // Always fetch latest data from server to ensure no stale props or stale client cache
  useEffect(() => {
    let isMounted = true;
    async function fetchLatest() {
      try {
        const res = await fetch(`/api/cms/save?slug=${initialData.slug}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const latest = await res.json();
          if (isMounted && latest && !latest.error && latest.slug) {
            setData(latest);
          }
        }
      } catch (err) {
        console.warn("Could not fetch latest case study data:", err);
      }
    }
    fetchLatest();
    return () => {
      isMounted = false;
    };
  }, [initialData.slug]);
  const [saveStatus, setSaveStatus] = useState<string>("");
  const [uploadingHero, setUploadingHero] = useState<boolean>(false);
  const [uploadingThumb, setUploadingThumb] = useState<boolean>(false);
  const [uploadingLogo, setUploadingLogo] = useState<boolean>(false);

  const heroInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Upload handler for showcase media & client logo using direct FormData (handles large images cleanly)
  const handleMediaUpload = async (
    file: File,
    targetField: "heroImageUrl" | "thumbnailUrl" | "clientLogo"
  ) => {
    if (targetField === "heroImageUrl") setUploadingHero(true);
    if (targetField === "thumbnailUrl") setUploadingThumb(true);
    if (targetField === "clientLogo") setUploadingLogo(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/cms/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Upload failed");
      }

      const resData = await res.json();
      if (resData.url) {
        if (targetField === "clientLogo") {
          setData((prev) => ({
            ...prev,
            client: {
              ...prev.client,
              logoUrl: resData.url,
            },
          }));
        } else {
          setData((prev) => ({
            ...prev,
            [targetField]: resData.url,
          }));
        }
        setSaveStatus("Image uploaded! Don't forget to Save Changes.");
        setTimeout(() => setSaveStatus(""), 4000);
      } else {
        throw new Error("No URL returned from server");
      }
    } catch (err: any) {
      console.error("Upload error:", err);
      alert(`Gagal mengupload gambar: ${err.message || "Silakan coba lagi"}`);
    } finally {
      if (targetField === "heroImageUrl") setUploadingHero(false);
      if (targetField === "thumbnailUrl") setUploadingThumb(false);
      if (targetField === "clientLogo") setUploadingLogo(false);
    }
  };

  // Update field metadata
  const handleFieldChange = (field: keyof CaseStudy, value: any) => {
    setData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleClientChange = (field: "name" | "logoUrl", value: string) => {
    setData((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        [field]: value,
      },
    }));
  };

  // Section Handlers: Update title dan otomatis samakan ID dengan judulnya!
  const handleSectionTitleChange = (idx: number, newTitle: string) => {
    setData((prev) => {
      const updated = [...prev.sections];
      const autoId = slugifyTitle(newTitle) || `section-${idx + 1}`;
      updated[idx] = {
        ...updated[idx],
        title: newTitle,
        id: autoId, // ID disamakan otomatis dengan Section Title / Heading
      };
      return { ...prev, sections: updated };
    });
  };

  const handleSectionContentChange = (idx: number, newContent: string) => {
    setData((prev) => {
      const updated = [...prev.sections];
      updated[idx] = { ...updated[idx], markdown: newContent };
      return { ...prev, sections: updated };
    });
  };

  const handleAddSection = () => {
    const newIndex = data.sections.length + 1;
    const defaultTitle = `Section ${newIndex}`;
    const newSection: CaseStudySection = {
      id: slugifyTitle(defaultTitle),
      title: defaultTitle,
      markdown: "Tuliskan konten detail untuk section ini...",
    };
    setData((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }));
  };

  const handleDeleteSection = (idx: number) => {
    if (confirm("Apakah kamu yakin ingin menghapus section ini?")) {
      setData((prev) => ({
        ...prev,
        sections: prev.sections.filter((_, i) => i !== idx),
      }));
    }
  };

  const handleMoveSection = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= data.sections.length) return;

    setData((prev) => {
      const updated = [...prev.sections];
      const temp = updated[idx];
      updated[idx] = updated[targetIdx];
      updated[targetIdx] = temp;
      return { ...prev, sections: updated };
    });
  };

  const handleSave = async () => {
    setSaveStatus("Saving changes...");
    try {
      // 1. Save to local storage for fast client fallback
      try {
        localStorage.setItem(`cms_case_study_${data.slug}`, JSON.stringify(data));
      } catch (localErr) {
        console.warn("Could not save to localStorage (quota or disabled):", localErr);
      }

      // 2. Persist to server store via API
      const response = await fetch("/api/cms/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${response.status}`);
      }

      setSaveStatus("Changes saved and live in Case Study!");
      setTimeout(() => setSaveStatus(""), 4000);
    } catch (e: any) {
      console.error("Save error:", e);
      setSaveStatus(`Error saving changes: ${e.message || "Please retry"}`);
      setTimeout(() => setSaveStatus(""), 5000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb / Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
          <Link href="/cms" className="transition hover:text-black">
            Case Studies
          </Link>
          <span>/</span>
          <span className="font-semibold text-neutral-900">{data.title}</span>
        </div>

        <div className="flex items-center gap-3">
          {saveStatus && (
            <span className="text-xs font-medium text-emerald-600 animate-pulse">
              {saveStatus}
            </span>
          )}
          <Link
            href={`/case-study/${data.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition hover:bg-neutral-50"
          >
            <span>Live Preview</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17l9.2-9.2M17 17V7H7" />
            </svg>
          </Link>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-neutral-800 active:scale-95"
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column: Metadata & Hero Visual */}
        <div className="space-y-6 lg:col-span-1">
          {/* Card Showcase / Visual */}
          <div className="space-y-4 rounded-xl border border-black/8 bg-white p-5 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Showcase Media
            </h2>

            <div className="space-y-5">
              {/* Hero Showcase Banner */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-neutral-700">
                    Hero Showcase Banner
                  </label>
                  {data.heroImageUrl && (
                    <button
                      type="button"
                      onClick={() => handleFieldChange("heroImageUrl", "")}
                      className="text-[10px] text-neutral-400 hover:text-rose-500"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-black/10 bg-[#F6F6F6]">
                  {data.heroImageUrl ? (
                    <Image
                      src={data.heroImageUrl}
                      alt={data.title}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 400px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-neutral-400">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>No Banner Uploaded</span>
                    </div>
                  )}
                </div>

                <input
                  type="file"
                  ref={heroInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleMediaUpload(f, "heroImageUrl");
                    e.target.value = "";
                  }}
                />

                <button
                  type="button"
                  disabled={uploadingHero}
                  onClick={() => heroInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 hover:border-black/30 disabled:opacity-50"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>{uploadingHero ? "Uploading Banner..." : "Upload Hero Banner File"}</span>
                </button>
              </div>

              {/* Landing Card Thumbnail */}
              <div className="space-y-2 border-t border-black/6 pt-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-neutral-700">
                    Landing Card Thumbnail
                  </label>
                  {data.thumbnailUrl && (
                    <button
                      type="button"
                      onClick={() => handleFieldChange("thumbnailUrl", "")}
                      className="text-[10px] text-neutral-400 hover:text-rose-500"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-black/10 bg-[#F6F6F6]">
                  {data.thumbnailUrl ? (
                    <Image
                      src={data.thumbnailUrl}
                      alt={data.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 400px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-neutral-400">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>No Thumbnail Uploaded</span>
                    </div>
                  )}
                </div>

                <input
                  type="file"
                  ref={thumbInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleMediaUpload(f, "thumbnailUrl");
                    e.target.value = "";
                  }}
                />

                <button
                  type="button"
                  disabled={uploadingThumb}
                  onClick={() => thumbInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 hover:border-black/30 disabled:opacity-50"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>{uploadingThumb ? "Uploading Thumbnail..." : "Upload Thumbnail File"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Project Context & Client Details */}
          <div className="space-y-4 rounded-xl border border-black/8 bg-white p-5 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Context & Client
            </h2>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-neutral-700">
                  Client Name
                </label>
                <input
                  type="text"
                  value={data.client.name}
                  onChange={(e) => handleClientChange("name", e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-black/15 bg-white px-3 py-1.5 text-xs text-neutral-800 transition focus:border-black focus:outline-none"
                />
              </div>

              {/* Client Logo File Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-neutral-700">
                    Client Logo
                  </label>
                  {data.client.logoUrl && (
                    <button
                      type="button"
                      onClick={() => handleClientChange("logoUrl", "")}
                      className="text-[10px] text-neutral-400 hover:text-rose-500"
                    >
                      Remove Logo
                    </button>
                  )}
                </div>

                {data.client.logoUrl ? (
                  <div className="flex items-center gap-3 rounded-lg border border-black/10 bg-[#F6F6F6] p-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={data.client.logoUrl}
                      alt={data.client.name}
                      className="h-8 max-w-[120px] object-contain"
                    />
                    <span className="text-[11px] text-neutral-500">Logo active</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-neutral-400">
                    Jika logo kosong, sistem otomatis menampilkan nama klien berupa teks.
                  </p>
                )}

                <input
                  type="file"
                  ref={logoInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleMediaUpload(f, "clientLogo");
                    e.target.value = "";
                  }}
                />

                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 hover:border-black/30 disabled:opacity-50"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>{uploadingLogo ? "Uploading Logo..." : "Upload Client Logo File"}</span>
                </button>
              </div>

              <div>
                <label className="text-xs font-medium text-neutral-700">
                  Overline / Subtitle Category
                </label>
                <input
                  type="text"
                  value={data.overline}
                  onChange={(e) => handleFieldChange("overline", e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-black/15 bg-white px-3 py-1.5 text-xs text-neutral-800 transition focus:border-black focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-neutral-700">
                  Slug / URL Path
                </label>
                <input
                  type="text"
                  value={data.slug}
                  onChange={(e) => handleFieldChange("slug", e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-black/15 bg-white px-3 py-1.5 font-mono text-[11px] text-neutral-800 transition focus:border-black focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Title & Modular Rich Text Sections */}
        <div className="space-y-6 lg:col-span-2">
          {/* Main Title Section */}
          <div className="space-y-4 rounded-xl border border-black/8 bg-white p-6 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Main Case Study Title (H1) & Card Description
            </h2>
            <div>
              <label className="text-xs font-semibold text-neutral-700">
                Case Study Title
              </label>
              <input
                type="text"
                value={data.title}
                onChange={(e) => handleFieldChange("title", e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/15 bg-white px-4 py-2.5 text-base font-semibold text-neutral-900 transition focus:border-black focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700">
                Live Product URL (Tautan Langsung / Website Produk)
              </label>
              <div className="relative mt-1">
                <input
                  type="url"
                  value={data.liveUrl || ""}
                  onChange={(e) => handleFieldChange("liveUrl", e.target.value)}
                  placeholder="https://example.com atau link aplikasi live..."
                  className="w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 pl-8 text-xs text-neutral-800 transition focus:border-black focus:outline-none"
                />
                <span className="pointer-events-none absolute left-2.5 top-2.5 text-neutral-400">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                </span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-400">
                Tombol &quot;View Live Product&quot; akan otomatis muncul di bawah judul pada halaman detail case study.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-neutral-700">
                Card Description (Ringkasan pada Kartu Landing Page)
              </label>
              <textarea
                rows={3}
                value={data.summary || ""}
                onChange={(e) => handleFieldChange("summary", e.target.value)}
                placeholder="Tulis ringkasan singkat 1-2 kalimat yang akan muncul tepat di bawah judul pada kartu landing page..."
                className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2 text-xs text-neutral-800 transition focus:border-black focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-neutral-400">
                Teks ini menggantikan tulisan preview di bawah judul kartu landing page.
              </p>
            </div>
          </div>

          {/* Modular Sections Manager */}
          <div className="space-y-6 rounded-xl border border-black/8 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-2 border-b border-black/6 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900">
                  Modular Content Sections
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Section ID otomatis disinkronkan dengan judul. Konten menggunakan Rich Text (upload gambar, link, bullets).
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 hover:border-black/30"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Add Section</span>
              </button>
            </div>

            {/* List of Section Cards */}
            <div className="space-y-6">
              {data.sections.map((section, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-black/10 bg-[#FAFAFA] p-5 space-y-4"
                >
                  {/* Section Header Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/6 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded bg-black/8 text-[11px] font-bold text-neutral-700">
                        {idx + 1}
                      </span>
                      <span className="font-mono text-xs text-neutral-400">
                        ID: <code className="rounded bg-neutral-200/60 px-1 py-0.5 text-neutral-700 font-mono text-[11px]">{section.id}</code>
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Move Up */}
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, "up")}
                        disabled={idx === 0}
                        title="Move Up"
                        className="rounded p-1 text-neutral-500 hover:bg-black/5 disabled:opacity-30"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="18 15 12 9 6 15" />
                        </svg>
                      </button>

                      {/* Move Down */}
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, "down")}
                        disabled={idx === data.sections.length - 1}
                        title="Move Down"
                        className="rounded p-1 text-neutral-500 hover:bg-black/5 disabled:opacity-30"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(idx)}
                        title="Delete Section"
                        className="rounded p-1 text-rose-500 hover:bg-rose-50"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Section Title Input */}
                  <div>
                    <label className="text-xs font-semibold text-neutral-700">
                      Section Title / Heading
                    </label>
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) => handleSectionTitleChange(idx, e.target.value)}
                      placeholder="e.g. Problem Statement, Outcome, etc."
                      className="mt-1 w-full rounded-md border border-black/15 bg-white px-3 py-2 text-xs font-semibold text-neutral-900 transition focus:border-black focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-neutral-400">
                      ID section otomatis disamakan dengan judul ini untuk keperluan navigasi Table of Contents (Index).
                    </p>
                  </div>

                  {/* Rich Text Editor */}
                  <div>
                    <label className="mb-1 block text-xs font-medium text-neutral-700">
                      Section Content (Rich Text)
                    </label>
                    <RichTextEditor
                      value={section.markdown}
                      onChange={(newVal) => handleSectionContentChange(idx, newVal)}
                      placeholder="Tulis konten section, gunakan toolbar untuk upload gambar, link, atau bullets..."
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
