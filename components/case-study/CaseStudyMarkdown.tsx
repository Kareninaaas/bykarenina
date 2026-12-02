import Image from "next/image";
import type { Components } from "react-markdown";
import Markdown from "react-markdown";

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

const components: Components = {
  h3: ({ children }) => (
    <h3 className="pt-3 text-base font-semibold leading-6 text-[#363636]">{children}</h3>
  ),
  p: ({ children }) => {
    // If the paragraph directly wraps an image or block-level element, render it as a div
    // to avoid the invalid HTML error: In HTML, <div> cannot be a descendant of <p>.
    const hasBlockChild = Array.isArray(children)
      ? children.some(
          (child: any) =>
            child?.type === "img" ||
            child?.props?.src ||
            child?.type?.name === "img" ||
            child?.key?.includes?.("img")
        )
      : (children as any)?.type === "img" || (children as any)?.props?.src;

    if (hasBlockChild) {
      return <div className="space-y-4">{children}</div>;
    }

    return (
      <p className="max-w-none text-sm leading-7 text-[#363636]">{children}</p>
    );
  },
  ul: ({ children }) => (
    <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-[#363636]">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-2 pl-5 text-sm leading-7 text-[#363636]">{children}</ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: ({ href, children }) => {
    // If a standalone YouTube link is written in markdown, embed it automatically
    const ytId = href ? extractYouTubeId(href) : null;
    if (ytId && typeof children === "string" && (children === href || children.includes("youtu"))) {
      return (
        <div className="media-embed-wrap align-center size-full my-4">
          <div className="video-container">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title="YouTube video player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      );
    }
    return (
      <a href={href} className="underline underline-offset-2" target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => {
    if (!src || typeof src !== "string" || src.trim() === "") {
      return null;
    }
    const isLocal = src.startsWith("/");
    return (
      <div className="media-embed-wrap align-center size-full my-4">
        {isLocal ? (
          <Image
            src={src}
            alt={alt ?? ""}
            width={1280}
            height={720}
            sizes="(max-width: 640px) 100vw, 640px"
            loading="lazy"
            className="w-full h-auto rounded-2xl bg-[#f5f5f5] object-contain"
          />
        ) : (
          <img
            src={src}
            alt={alt ?? ""}
            loading="lazy"
            decoding="async"
            className="w-full rounded-2xl bg-[#f5f5f5] object-contain"
          />
        )}
      </div>
    );
  },
};

export default function CaseStudyMarkdown({ markdown }: { markdown: string }) {
  // If the content is authored as HTML from the rich-text WYSIWYG editor, render it directly
  const isHtml = /<\/?[a-z][\s\S]*>/i.test(markdown || "");

  if (isHtml) {
    // Strip leading / trailing empty wrapper tags or blank paragraphs/breaks
    let cleanedHtml = (markdown || "").trim();
    cleanedHtml = cleanedHtml.replace(/^(?:<(?:div|p)>\s*(?:<br\s*\/?>)?\s*<\/(?:div|p)>|<br\s*\/?>)+/gi, "");
    cleanedHtml = cleanedHtml.replace(/(?:<(?:div|p)>\s*(?:<br\s*\/?>)?\s*<\/(?:div|p)>|<br\s*\/?>)+$/gi, "");

    // Strip editor-only delete buttons from public display
    cleanedHtml = cleanedHtml.replace(/<button[^>]*class="[^"]*media-delete-btn[^"]*"[^>]*>.*?<\/button>/gi, "");

    // Ensure embedded CMS images below the hero lazy-load and decode asynchronously
    cleanedHtml = cleanedHtml.replace(/<img(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"');

    return (
      <div
        className="space-y-4 text-sm leading-7 text-[#363636] max-w-full overflow-hidden [&_*]:max-w-full [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#111] [&_h1]:my-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#111] [&_h2]:my-3 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-[#111] [&_h3]:my-2.5 [&_h4]:text-base [&_h4]:font-semibold [&_h4]:text-[#222] [&_h4]:my-2 [&_h5]:text-sm [&_h5]:font-semibold [&_h5]:text-[#222] [&_h5]:my-1.5 [&_img]:rounded-2xl [&_img]:bg-[#f5f5f5] [&_img]:object-contain [&_img]:h-auto [&_img]:max-w-full [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline"
        dangerouslySetInnerHTML={{ __html: cleanedHtml }}
      />
    );
  }

  return (
    <div className="space-y-5 max-w-full overflow-hidden [&_*]:max-w-full">
      <Markdown components={components}>{markdown}</Markdown>
    </div>
  );
}
