"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import type { CaseStudy } from "@/types/case-study";

interface CMSCaseStudyTableProps {
  initialStudies: CaseStudy[];
}

export default function CMSCaseStudyTable({ initialStudies }: CMSCaseStudyTableProps) {
  const [studies, setStudies] = useState<CaseStudy[]>(initialStudies);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [reordering, setReordering] = useState<boolean>(false);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [isSavingAll, setIsSavingAll] = useState<boolean>(false);
  const [saveAllFeedback, setSaveAllFeedback] = useState<string>("");

  // Sync with freshest server data on mount or when returning to page
  useEffect(() => {
    let isMounted = true;
    async function refreshData() {
      try {
        const res = await fetch("/api/case-studies", { cache: "no-store" });
        if (res.ok) {
          const freshData = await res.json();
          if (isMounted && freshData) {
            setStudies(Array.isArray(freshData) ? freshData : Object.values(freshData));
          }
        }
      } catch (e) {
        console.warn("Could not fetch fresh case studies in table:", e);
      }
    }
    refreshData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveAll = async () => {
    setIsSavingAll(true);
    setSaveAllFeedback("");

    try {
      const updates = studies.map((s, idx) => ({
        slug: s.slug,
        active: s.active !== false,
        clickable: s.clickable !== false,
        order: idx,
      }));

      const res = await fetch("/api/cms/save-all-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });

      if (!res.ok) {
        throw new Error("Failed to save changes");
      }

      setSaveAllFeedback("Semua pengaturan berhasil disimpan!");
      setTimeout(() => setSaveAllFeedback(""), 4000);
    } catch (err: any) {
      console.error(err);
      alert("Gagal menyimpan pengaturan: " + (err.message || "Silakan coba lagi"));
    } finally {
      setIsSavingAll(false);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (reordering) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= studies.length) return;

    // Create reordered array
    const newStudies = [...studies];
    const [movedItem] = newStudies.splice(index, 1);
    newStudies.splice(targetIndex, 0, movedItem);

    // Optimistically update UI
    setStudies(newStudies);
    setReordering(true);

    try {
      const orderedSlugs = newStudies.map((s) => s.slug);
      const res = await fetch("/api/cms/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedSlugs }),
      });

      if (!res.ok) {
        throw new Error("Failed to persist order");
      }
    } catch (err) {
      console.error("Order update failed:", err);
      // Revert on error
      setStudies(studies);
      alert("Gagal mengubah urutan. Silakan coba lagi.");
    } finally {
      setReordering(false);
    }
  };

  const handleToggle = async (slug: string, field: "active" | "clickable", currentValue: boolean) => {
    const nextValue = !currentValue;
    const key = `${slug}-${field}`;
    setTogglingKey(key);

    // Optimistic update
    setStudies((prev) =>
      prev.map((s) => (s.slug === slug ? { ...s, [field]: nextValue } : s))
    );

    try {
      const res = await fetch("/api/cms/toggle-setting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, field, value: nextValue }),
      });

      if (!res.ok) {
        throw new Error("Failed to update setting");
      }
    } catch (err) {
      console.error(err);
      // Revert optimistic update
      setStudies((prev) =>
        prev.map((s) => (s.slug === slug ? { ...s, [field]: currentValue } : s))
      );
      alert(`Gagal mengubah status ${field}. Silakan coba lagi.`);
    } finally {
      setTogglingKey(null);
    }
  };

  const handleDelete = async (slug: string, title: string) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus case study "${title}"?\n\nData yang dihapus tidak dapat dikembalikan.`
    );
    if (!confirmed) return;

    setDeletingSlug(slug);
    const previousStudies = [...studies];

    // Optimistically remove from state
    setStudies((prev) => prev.filter((s) => s.slug !== slug));

    try {
      const res = await fetch("/api/cms/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });

      if (!res.ok) {
        throw new Error("Failed to delete case study");
      }
    } catch (err) {
      console.error("Delete failed:", err);
      // Revert on error
      setStudies(previousStudies);
      alert("Gagal menghapus case study. Silakan coba lagi.");
    } finally {
      setDeletingSlug(null);
    }
  };

  const activeCount = studies.filter((s) => s.active !== false).length;
  const clickableCount = studies.filter((s) => s.clickable !== false).length;

  return (
    <div className="space-y-8">
      {/* Metrics / Status Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-black/8 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            Total Case Studies
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
            {studies.length}
          </div>
          <div className="mt-1 text-xs text-neutral-500">All available in directory</div>
        </div>

        <div className="rounded-xl border border-black/8 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            Landing Page Status
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-emerald-600">
              {activeCount} Active
            </span>
            <span className="text-xs text-neutral-400">/</span>
            <span className="text-sm font-semibold text-blue-600">
              {clickableCount} Clickable
            </span>
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Controls display & click navigation
          </div>
        </div>

        <div className="rounded-xl border border-black/8 bg-white p-5 shadow-xs">
          <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            Overview Mode
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
            {activeCount - clickableCount > 0 ? `${activeCount - clickableCount} Teaser-only` : "All Interactive"}
          </div>
          <div className="mt-1 text-xs text-neutral-500">Non-clickable shows overview without opening detail</div>
        </div>
      </div>

      {/* Case Studies Table / Editorial List */}
      <div className="overflow-hidden rounded-xl border border-black/8 bg-white shadow-xs">
        <div className="border-b border-black/6 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-neutral-900">
              All Case Studies
            </h2>
            <span className="text-xs text-neutral-500">
              <strong>Visibility:</strong> tampil di landing page &nbsp;|&nbsp; <strong>Interaction:</strong> dapat diklik untuk buka detail
            </span>
          </div>

          {/* Save All Changes Button */}
          <div className="flex items-center gap-3">
            {saveAllFeedback && (
              <span className="text-xs font-medium text-emerald-600 animate-pulse">
                ✓ {saveAllFeedback}
              </span>
            )}
            <button
              type="button"
              disabled={isSavingAll}
              onClick={handleSaveAll}
              className={`inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-neutral-800 active:scale-98 ${
                isSavingAll ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span>{isSavingAll ? "Saving..." : "Save All Changes"}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-black/6">
          {studies.map((item, index) => {
            const isActive = item.active !== false; // defaults to true
            const isClickable = item.clickable !== false; // defaults to true
            const isTogglingActive = togglingKey === `${item.slug}-active`;
            const isTogglingClickable = togglingKey === `${item.slug}-clickable`;
            const isFirst = index === 0;
            const isLast = index === studies.length - 1;

            return (
              <div
                key={item.slug}
                className="flex flex-col gap-4 p-6 transition-colors hover:bg-neutral-50/75 md:flex-row md:items-center md:justify-between"
              >
                {/* Left Details with Order Buttons */}
                <div className="flex items-center gap-3">
                  {/* Order controls: Up / Down arrow buttons */}
                  <div className="flex flex-col items-center justify-center gap-1 shrink-0 pr-1">
                    <button
                      type="button"
                      disabled={isFirst || reordering}
                      onClick={() => handleMove(index, "up")}
                      className={`flex h-7 w-7 items-center justify-center rounded-md border border-black/10 bg-white text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 active:scale-95 ${
                        isFirst || reordering
                          ? "opacity-25 cursor-not-allowed hover:bg-white hover:text-neutral-600"
                          : ""
                      }`}
                      title={isFirst ? "Sudah paling atas" : "Pindahkan ke atas"}
                      aria-label="Pindah ke atas"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m18 15-6-6-6 6" />
                      </svg>
                    </button>

                    <span className="text-[10px] font-mono font-bold text-neutral-400">
                      {index + 1}
                    </span>

                    <button
                      type="button"
                      disabled={isLast || reordering}
                      onClick={() => handleMove(index, "down")}
                      className={`flex h-7 w-7 items-center justify-center rounded-md border border-black/10 bg-white text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 active:scale-95 ${
                        isLast || reordering
                          ? "opacity-25 cursor-not-allowed hover:bg-white hover:text-neutral-600"
                          : ""
                      }`}
                      title={isLast ? "Sudah paling bawah" : "Pindahkan ke bawah"}
                      aria-label="Pindah ke bawah"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-black/10 bg-[#F6F6F6]">
                      {item.heroImageUrl || item.thumbnailUrl ? (
                        <Image
                          src={item.heroImageUrl || item.thumbnailUrl}
                          alt={item.title}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                          No Media
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          {item.client?.name || "Client"}
                        </span>
                        <span className="text-neutral-300">•</span>
                        <span className="text-xs font-medium text-neutral-500">
                          {item.overline}
                        </span>
                        {!isClickable && (
                          <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-700 border border-amber-200">
                            Overview Only
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-semibold tracking-tight text-neutral-900">
                        {item.title}
                      </h3>

                      <div className="flex items-center gap-3 text-xs text-neutral-400">
                        <span>
                          Slug: <code className="font-mono text-neutral-600">{item.slug}</code>
                        </span>
                        <span>•</span>
                        <span>{item.sections?.length || 0} modular sections</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Controls: Active Toggle, Clickable Toggle & Action Buttons */}
                <div className="flex flex-wrap items-center gap-4 pt-2 md:pt-0">
                  {/* Active / Inactive Switch */}
                  <div className="flex items-center gap-2 pr-3 border-r border-neutral-200">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider">Visibility</span>
                      <span
                        className={`text-xs font-semibold ${
                          isActive ? "text-emerald-700" : "text-neutral-400"
                        }`}
                      >
                        {isActive ? "Active" : "Hidden"}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isActive}
                      disabled={isTogglingActive}
                      onClick={() => handleToggle(item.slug, "active", isActive)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:ring-offset-2 ${
                        isActive ? "bg-emerald-600" : "bg-neutral-300"
                      } ${isTogglingActive ? "opacity-50 cursor-not-allowed" : ""}`}
                      title={isActive ? "Deactivate (Sembunyikan dari landing page)" : "Activate (Tampilkan di landing page)"}
                    >
                      <span className="sr-only">Toggle active status</span>
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          isActive ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Clickable / Non-Clickable Switch */}
                  <div className="flex items-center gap-2 pr-3 border-r border-neutral-200">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider">Interaction</span>
                      <span
                        className={`text-xs font-semibold ${
                          isClickable ? "text-blue-700" : "text-amber-700"
                        }`}
                      >
                        {isClickable ? "Clickable" : "Teaser only"}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isClickable}
                      disabled={isTogglingClickable}
                      onClick={() => handleToggle(item.slug, "clickable", isClickable)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:ring-offset-2 ${
                        isClickable ? "bg-blue-600" : "bg-neutral-300"
                      } ${isTogglingClickable ? "opacity-50 cursor-not-allowed" : ""}`}
                      title={isClickable ? "Ubah ke Non-clickable (hanya overview project di landing page)" : "Ubah ke Clickable (dapat diklik untuk melihat detail)"}
                    >
                      <span className="sr-only">Toggle clickable status</span>
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          isClickable ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/cms/${item.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition hover:border-black/30 hover:bg-neutral-50"
                    >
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
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                      <span>Edit</span>
                    </Link>

                    <Link
                      href={`/case-study/${item.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200/80"
                    >
                      <span>Preview</span>
                      <svg
                        width="11"
                        height="11"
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

                    {/* Delete Button */}
                    <button
                      type="button"
                      disabled={deletingSlug === item.slug}
                      onClick={() => handleDelete(item.slug, item.title)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/60 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100 hover:text-red-700 ${
                        deletingSlug === item.slug ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      title={`Hapus case study ${item.title}`}
                    >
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
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                      </svg>
                      <span>{deletingSlug === item.slug ? "Deleting..." : "Delete"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
