"use client";

import Swal from "sweetalert2";
import { motion, AnimatePresence } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Search,
  Calendar,
  X,
  ArrowUp,
  ArrowDown,
  Heading,
  Type,
  Image as ImageIcon,
  Layout,
  ExternalLink,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Palette,
  RotateCcw,
  Video,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
} from "lucide-react";
import { useAdminAds } from "@/hooks/useAdvertisements";
import { useArticles } from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import { handleImageError } from "@/utils/imageFallback";
import { API_BASE_URL } from "@/utils/apiBase";
import { useAuth, authFetch as adminFetch } from "@/contexts/AuthContext";
import { FormattedText, stripFormatting } from "@/utils/textFormatter";

const BLOCK_TYPES = [
  { type: "heading", label: "Heading", icon: Heading },
  { type: "subheading", label: "Sub Heading", icon: Type },
  { type: "paragraph", label: "Paragraph", icon: Type },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "video", label: "Video", icon: Video },
  { type: "youtube", label: "YouTube", icon: ExternalLink },
  { type: "ad", label: "Advertisement", icon: Layout },
];

const DEFAULT_CATEGORY_OPTIONS = [
  { value: "state", label: "State" },
  { value: "national", label: "National" },
  { value: "world", label: "World" },
  { value: "sports", label: "Sports" },
  { value: "business", label: "Business" },
  { value: "tech", label: "Technology" },
  { value: "environment", label: "Environment" },
  { value: "health", label: "Health" },
  { value: "general", label: "General" },
];

const createBlock = (type) => {
  const base = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
  };

  if (type === "image") return { ...base, url: "", caption: "" };
  if (type === "video") return { ...base, url: "", caption: "" };
  if (type === "youtube") return { ...base, url: "" };
  if (type === "ad") {
    return {
      ...base,
      label: "Advertisement",
      size: "300x250",
      imageUrl: "",
      linkUrl: "",
      alt: "Advertisement",
      adId: null,
    };
  }

  return { ...base, content: "", align: "left" };
};

const createBlockId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeExistingBlocks = (blocks = []) =>
  blocks
    .filter((block) => block && typeof block === "object")
    .map((block) => {
      if (block.type === "image") {
        return {
          ...createBlock("image"),
          ...block,
          id: block.id || createBlockId(),
          url: block.url || "",
          caption: block.caption || "",
        };
      }

      if (block.type === "video") {
        return {
          ...createBlock("video"),
          ...block,
          id: block.id || createBlockId(),
          url: block.url || "",
          caption: block.caption || "",
        };
      }

      if (block.type === "youtube") {
        return {
          ...createBlock("youtube"),
          ...block,
          id: block.id || createBlockId(),
          url: block.url || "",
        };
      }

      if (block.type === "ad") {
        return {
          ...createBlock("ad"),
          ...block,
          id: block.id || createBlockId(),
          label: block.label || "Advertisement",
          size: block.size || "300x250",
          imageUrl: block.imageUrl || "",
          linkUrl: block.linkUrl || "",
          alt: block.alt || "Advertisement",
          adId: block.adId || null,
        };
      }

      return {
        ...createBlock(block.type || "paragraph"),
        ...block,
        id: block.id || createBlockId(),
        content: typeof block.content === "string" ? block.content : "",
        align: block.align && block.align !== "justify" && ["left", "center", "right"].includes(block.align) ? block.align : "left",
      };
    });

const decodeHtml = (value = "") => {
  if (typeof window === "undefined") return value;
  const tmp = document.createElement("textarea");
  tmp.innerHTML = value;
  return tmp.value;
};

const htmlToPlainTextWithBreaks = (element) => {
  const withBreaks = element.innerHTML.replace(/<br\s*\/?>/gi, "\n");
  const tmp = element.ownerDocument.createElement("div");
  tmp.innerHTML = withBreaks;
  return tmp.textContent?.trim() || "";
};

const parseBlocksFromContentHtml = (contentHtml = "") => {
  if (!contentHtml?.trim()) return [];

  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    const stripped = contentHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return stripped ? [{ ...createBlock("paragraph"), content: decodeHtml(stripped) }] : [];
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="builder-root">${contentHtml}</div>`, "text/html");
  const root = doc.getElementById("builder-root");
  if (!root) return [];

  const parsed = [];

  const pushParagraph = (text) => {
    const normalized = text?.replace(/\s+$/g, "").trim();
    if (!normalized) return;
    parsed.push({ ...createBlock("paragraph"), content: normalized });
  };

  const parseNode = (node) => {
    if (!node) return;

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) pushParagraph(text);
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.tagName.toLowerCase();

    if (tag === "h1" || tag === "h2") {
      const text = node.textContent?.trim();
      if (text) parsed.push({ ...createBlock("heading"), content: text });
      return;
    }

    if (tag === "h3") {
      const text = node.textContent?.trim();
      if (text) parsed.push({ ...createBlock("subheading"), content: text });
      return;
    }

    if (tag === "p") {
      pushParagraph(htmlToPlainTextWithBreaks(node));
      return;
    }

    if (tag === "figure") {
      const img = node.querySelector("img");
      if (!img) return;

      parsed.push({
        ...createBlock("image"),
        url: img.getAttribute("src") || "",
        caption: node.querySelector("figcaption")?.textContent?.trim() || "",
      });
      return;
    }

    if (tag === "img") {
      if (node.closest("figure")) return;

      parsed.push({
        ...createBlock("image"),
        url: node.getAttribute("src") || "",
        caption: "",
      });
      return;
    }

    if (tag === "div") {
      const strong = node.querySelector("strong");
      const adFooter = Array.from(node.querySelectorAll("div")).find((div) =>
        /\bAd\b/i.test(div.textContent || ""),
      );
      const hasAdShell = Boolean(strong && /ad/i.test(strong.textContent || "")) || Boolean(adFooter);

      if (hasAdShell) {
        const img = node.querySelector("img");
        const link = node.querySelector("a[href]");
        const footerText = adFooter?.textContent?.trim() || "";
        const footerSize = footerText.replace(/^Ad\s*[•-]?\s*/i, "").trim();
        const placeholderSize =
          Array.from(node.children)
            .find((child) => child.tagName?.toLowerCase() === "div" && !/\bAd\b/i.test(child.textContent || ""))
            ?.textContent?.trim() || "";

        parsed.push({
          ...createBlock("ad"),
          label: strong?.textContent?.trim() || "Advertisement",
          size: footerSize || placeholderSize || "300x250",
          imageUrl: img?.getAttribute("src") || "",
          linkUrl: link?.getAttribute("href") || "",
          alt: img?.getAttribute("alt") || strong?.textContent?.trim() || "Advertisement",
        });
        return;
      }
    }

    Array.from(node.childNodes).forEach(parseNode);
  };

  Array.from(root.childNodes).forEach(parseNode);

  if (parsed.length > 0) {
    return normalizeExistingBlocks(parsed);
  }

  const fallbackText = root.textContent?.replace(/\s+/g, " ").trim();
  return fallbackText ? [{ ...createBlock("paragraph"), content: fallbackText }] : [];
};

const getInitialBlocks = (article) => {
  if (article?.blocks?.length) {
    const normalizedBlocks = normalizeExistingBlocks(article.blocks);
    const hasStructuredBlock = normalizedBlocks.some((block) => block.type !== "paragraph");
    const hasHtmlInParagraph = normalizedBlocks.some(
      (block) => block.type === "paragraph" && /<[^>]+>/.test(block.content || ""),
    );

    if (!hasStructuredBlock && hasHtmlInParagraph) {
      const reparsedBlocks = parseBlocksFromContentHtml(
        normalizedBlocks
          .filter((block) => block.type === "paragraph")
          .map((block) => block.content)
          .join("\n\n"),
      );

      if (reparsedBlocks.length) {
        return reparsedBlocks;
      }
    }

    return normalizedBlocks;
  }

  if (article?.content) {
    const parsedBlocks = parseBlocksFromContentHtml(article.content);
    if (parsedBlocks.length) {
      return parsedBlocks;
    }
  }

  return [createBlock("heading"), createBlock("paragraph")];
};

const escapeHtml = (value = "") =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const applyInlineFormatting = (value = "") => {
  if (!value) return "";
  let formatted = String(value);

  // **bold** -> <strong>...</strong>
  formatted = formatted.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // {i}text{/i} -> <em>...</em>
  formatted = formatted.replace(/\{i\}([\s\S]*?)\{\/i\}/gi, "<em>$1</em>");

  // {u}text{/u} -> <u>...</u>
  formatted = formatted.replace(/\{u\}([\s\S]*?)\{\/u\}/gi, "<u>$1</u>");

  // {mark}text{/mark} -> <mark>...</mark>
  formatted = formatted.replace(/\{mark\}([\s\S]*?)\{\/mark\}/gi, "<mark>$1</mark>");

  // {color:#hex}text{/color} -> <span style="color:#hex">...</span>
  formatted = formatted.replace(/\{color:([^}]+)\}([\s\S]*?)\{\/color\}/gi, '<span style="color: $1">$2</span>');

  // Clean remaining bracket artifacts
  formatted = formatted.replace(/\{color:[^}]+\}/gi, "");
  formatted = formatted.replace(/\{\/color\}/gi, "");

  return formatted;
};

const getTextAlignStyle = (align) => {
  const normalized = ["left", "center", "right", "justify"].includes(align) ? align : "justify";
  return normalized === "left" ? "" : ` style="text-align:${normalized};"`;
};

const toContentHtml = (blocks = []) =>
  blocks
    .map((block) => {
      if (block.type === "title" && block.content?.trim()) {
        return `<h1${getTextAlignStyle(block.align)}>${applyInlineFormatting(block.content.trim())}</h1>`;
      }

      if (block.type === "heading" && block.content?.trim()) {
        return `<h2${getTextAlignStyle(block.align)}>${applyInlineFormatting(block.content.trim())}</h2>`;
      }

      if (block.type === "subheading" && block.content?.trim()) {
        return `<h3${getTextAlignStyle(block.align)}>${applyInlineFormatting(block.content.trim())}</h3>`;
      }

      if (block.type === "paragraph" && block.content?.trim()) {
        return block.content
          .trim()
          .split(/\n{2,}/)
          .map((paragraph) => `<p${getTextAlignStyle(block.align)}>${applyInlineFormatting(paragraph.trim()).replace(/\n+/g, "<br/>")}</p>`)
          .join("");
      }

      if (block.type === "image" && block.url?.trim()) {
        const caption = block.caption?.trim()
          ? `<figcaption>${escapeHtml(block.caption.trim())}</figcaption>`
          : "";
        return `<figure><img src="${escapeHtml(block.url.trim())}" alt="Article image"/>${caption}</figure>`;
      }

      if (block.type === "video" && block.url?.trim()) {
        const url = block.url.trim();
        const caption = block.caption?.trim()
          ? `<figcaption style="margin-top:6px;font-size:14px;color:#6b7280;text-align:center;">${escapeHtml(block.caption.trim())}</figcaption>`
          : "";

        const ytMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) || url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
        if (ytMatch && ytMatch[1]) {
          return `<figure style="margin:16px 0;"><div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:8px;background:#000;"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen></iframe></div>${caption}</figure>`;
        }

        return `<figure style="margin:16px 0;"><video src="${escapeHtml(url)}" controls playsinline style="width:100%;max-height:500px;border-radius:8px;display:block;background:#000;"></video>${caption}</figure>`;
      }

      if (block.type === "youtube" && block.url?.trim()) {
        const url = block.url.trim();
        // Try to extract video id
        const m = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) || url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/) ;
        const id = m ? m[1] : null;
        if (id) {
          const thumb = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
          return `<div style="margin:16px 0;"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;color:inherit;"><img src="${escapeHtml(thumb)}" alt="YouTube video" style="width:100%;height:auto;border-radius:8px;display:block;"/></a></div>`;
        }
        // fallback to link
        return `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></p>`;
      }

      if (block.type === "ad") {
        const adLabel = escapeHtml(block.label || "Advertisement");
        const adSize = escapeHtml(block.size || "300x250");
        const adAlt = escapeHtml(block.alt || block.label || "Advertisement");
        const adImage = block.imageUrl?.trim();
        const adLink = block.linkUrl?.trim();

        if (block.adId) {
          return `<div data-ad-id="${escapeHtml(String(block.adId))}" style="margin:16px 0;"></div>`;
        }

        if (adImage) {
          const imgTag = `<img src="${escapeHtml(adImage)}" alt="${adAlt}" style="width:100%;height:auto;border-radius:8px;display:block;"/>`;
          const media = adLink
            ? `<a href="${escapeHtml(adLink)}" target="_blank" rel="noopener noreferrer" style="display:block;">${imgTag}</a>`
            : imgTag;

          return `<div style="margin:16px 0;">${media}<div style="font-size:11px;color:#6b7280;margin-top:6px;text-align:right;">Ad${adSize ? ` • ${adSize}` : ""}</div></div>`;
        }

        return `<div style="border:1px dashed #9ca3af;padding:16px;text-align:center;background:#f3f4f6;border-radius:8px;margin:16px 0;"><strong>${adLabel}</strong><div style="font-size:12px;color:#6b7280;">${adSize}</div></div>`;
      }

      return "";
    })
    .filter(Boolean)
    .join("");

const extractImagesFromBlocks = (blocks = []) =>
  blocks.filter((block) => block.type === "image" && block.url?.trim()).map((block) => block.url.trim());

const inferSummaryFromBlocks = (blocks = []) => {
  const firstParagraph = blocks.find((block) => block.type === "paragraph" && block.content?.trim());
  if (!firstParagraph) return "";

  const summary = firstParagraph.content.trim().replace(/\s+/g, " ");
  return summary.length > 180 ? `${summary.slice(0, 177)}...` : summary;
};

const inferTitleFromBlocks = (blocks = []) => {
  const titleBlock = blocks.find((block) => block.type === "title" && block.content?.trim());
  if (titleBlock) return titleBlock.content.trim();

  const headingBlock = blocks.find((block) => block.type === "heading" && block.content?.trim());
  if (headingBlock) return headingBlock.content.trim();

  return "Untitled Article";
};

const getInitialCoverImage = (article) => {
  if (article?.image?.trim()) return article.image.trim();
  if (article?.images?.[0]?.trim()) return article.images[0].trim();
  return "";
};

const uploadImageFile = async (file, generateThumbnail = false) => {
  const formData = new FormData();
  formData.append("image", file);

  const url = `${API_BASE_URL}/uploads/image${generateThumbnail ? "?thumbnail=true" : ""}`;
  const response = await adminFetch(url, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.message || payload?.error || "Failed to upload image.");
  }

  const payload = await response.json();
  if (!payload?.url) {
    throw new Error("Upload succeeded but no image URL was returned.");
  }

  return { 
    url: payload.url, 
    thumbnailUrl: payload.thumbnailUrl 
  };
};

const uploadVideoFile = async (file) => {
  const formData = new FormData();
  formData.append("video", file);

  const url = `${API_BASE_URL}/uploads/video`;
  const response = await adminFetch(url, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload?.message || payload?.error || "Failed to upload video.");
  }

  const payload = await response.json();
  if (!payload?.url) {
    throw new Error("Upload succeeded but no video URL was returned.");
  }

  return { url: payload.url };
};

const PRESET_COLORS = [
  { name: "Remove Color (Default)", hex: "remove", isReset: true },
  { name: "Black", hex: "#000000" },
  { name: "Dark Gray", hex: "#374151" },
  { name: "Red", hex: "#ef4444" },
  { name: "Dark Red", hex: "#b91c1c" },
  { name: "Orange", hex: "#f97316" },
  { name: "Amber", hex: "#d97706" },
  { name: "Green", hex: "#16a34a" },
  { name: "Teal", hex: "#0d9488" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Indigo", hex: "#4f46e5" },
  { name: "Purple", hex: "#9333ea" },
  { name: "Pink", hex: "#ec4899" },
  { name: "White", hex: "#ffffff" },
];

const TextColorPicker = ({ onSelectColor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customColor, setCustomColor] = useState("#ef4444");
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handlePick = (hex) => {
    onSelectColor(hex);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
        title="Text Color"
      >
        <Palette className="h-4 w-4" style={{ color: customColor }} />
        <span className="hidden sm:inline text-xs font-medium">Color</span>
      </button>

      {isOpen && (
        <div className="absolute top-10 left-0 z-50 w-60 rounded-xl border border-gray-200 bg-white p-3 shadow-xl ring-1 ring-black/5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">Select Text Color</p>
          
          <button
            type="button"
            onClick={() => handlePick("remove")}
            className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 text-gray-500" />
            <span>Remove Color (Default)</span>
          </button>

          <div className="grid grid-cols-7 gap-1.5 mb-3">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => {
                  if (c.hex !== "remove") setCustomColor(c.hex);
                  handlePick(c.hex);
                }}
                className="relative flex h-6 w-6 items-center justify-center rounded-full border border-gray-300 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500 overflow-hidden"
                style={{ backgroundColor: c.isReset ? "#f3f4f6" : c.hex }}
                title={c.name}
              >
                {c.isReset && <RotateCcw className="h-3 w-3 text-gray-600" />}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 pt-2">
            <span className="text-xs text-gray-600 font-medium">Custom:</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="h-7 w-8 cursor-pointer rounded border border-gray-300 bg-transparent p-0"
              />
              <button
                type="button"
                onClick={() => handlePick(customColor)}
                className="rounded-md bg-primary-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FONT_SIZES = [
  { label: "Default", value: "remove" },
  { label: "8", value: "8px" },
  { label: "9", value: "9px" },
  { label: "10", value: "10px" },
  { label: "11", value: "11px" },
  { label: "12", value: "12px" },
  { label: "14", value: "14px" },
  { label: "16", value: "16px" },
  { label: "18", value: "18px" },
  { label: "20", value: "20px" },
  { label: "22", value: "22px" },
  { label: "24", value: "24px" },
  { label: "26", value: "26px" },
  { label: "28", value: "28px" },
  { label: "32", value: "32px" },
];

const FontSizePicker = ({ onSelectSize }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState("Size");
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const handlePick = (val) => {
    setSelectedSize(val === "remove" ? "Size" : val.replace("px", ""));
    onSelectSize(val);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors"
        title="Font Size"
      >
        <Type className="h-4 w-4 text-gray-600" />
        <span className="hidden sm:inline text-xs font-medium">{selectedSize}</span>
      </button>

      {isOpen && (
        <div className="absolute top-10 left-0 z-50 w-44 rounded-xl border border-gray-200 bg-white p-2 shadow-xl ring-1 ring-black/5 max-h-60 overflow-y-auto">
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">Select Font Size</p>
          {FONT_SIZES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => handlePick(s.value)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
            >
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const RichBlockEditor = ({ block, updateBlock }) => {
  const editorRef = useRef(null);
  const isSelfEditingRef = useRef(false);

  const parseToVisualHtml = (text = "") => {
    if (!text) return "";
    let html = String(text);

    // Convert closed color tags: {color:#hex}text{/color} -> <span style="color:#hex">text</span>
    html = html.replace(/\{color:([^}]+)\}([\s\S]*?)\{\/color\}/gi, '<span style="color: $1">$2</span>');
    // Convert unclosed color tags: {color:#hex}text -> <span style="color:#hex">text</span>
    html = html.replace(/\{color:([^}]+)\}([\s\S]*)/gi, '<span style="color: $1">$2</span>');

    // Convert closed size tags: {size:32px}text{/size} -> <span style="font-size: 32px">text</span>
    html = html.replace(/\{size:([^}]+)\}([\s\S]*?)\{\/size\}/gi, '<span style="font-size: $1">$2</span>');
    html = html.replace(/\{size:([^}]+)\}([\s\S]*)/gi, '<span style="font-size: $1">$2</span>');

    // Convert font size attributes fallback: <font size="7"> -> <span style="font-size: 32px">
    html = html.replace(/<font\s+size=["']?7["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 32px">$1</span>');
    html = html.replace(/<font\s+size=["']?6["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 28px">$1</span>');
    html = html.replace(/<font\s+size=["']?5["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 24px">$1</span>');
    html = html.replace(/<font\s+size=["']?4["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 18px">$1</span>');

    // Convert legacy bold, italic, underline, highlight
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\{i\}([\s\S]*?)\{\/i\}/gi, "<em>$1</em>");
    html = html.replace(/\{u\}([\s\S]*?)\{\/u\}/gi, "<u>$1</u>");
    html = html.replace(/\{mark\}([\s\S]*?)\{\/mark\}/gi, "<mark>$1</mark>");

    // Strip any raw leftover bracket tags completely
    html = html.replace(/\{color:[^}]+\}/gi, "");
    html = html.replace(/\{\/color\}/gi, "");
    html = html.replace(/\{size:[^}]+\}/gi, "");
    html = html.replace(/\{\/size\}/gi, "");
    html = html.replace(/\{[a-z/]+\}/gi, "");

    return html;
  };

  useEffect(() => {
    if (editorRef.current && !isSelfEditingRef.current) {
      const visualHtml = parseToVisualHtml(block.content || "");
      if (editorRef.current.innerHTML !== visualHtml) {
        editorRef.current.innerHTML = visualHtml;
      }
    }
  }, [block.id, block.content]);

  const handleInput = () => {
    if (editorRef.current) {
      isSelfEditingRef.current = true;
      updateBlock(block.id, { content: editorRef.current.innerHTML });
      requestAnimationFrame(() => {
        isSelfEditingRef.current = false;
      });
    }
  };

  const applyFormat = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    try {
      document.execCommand("styleWithCSS", false, true);
    } catch {}

    if (command === "foreColor") {
      if (value === "remove" || value === "inherit" || value === "initial") {
        document.execCommand("removeFormat", false, null);
        const colorSpans = editorRef.current.querySelectorAll('[style*="color"], font[color]');
        colorSpans.forEach((el) => {
          el.style.color = "";
          if (el.hasAttribute("color")) el.removeAttribute("color");
          if (!el.getAttribute("style")) {
            const fragment = document.createDocumentFragment();
            while (el.firstChild) {
              fragment.appendChild(el.firstChild);
            }
            el.parentNode.replaceChild(fragment, el);
          }
        });
      } else {
        document.execCommand("foreColor", false, value);
      }
    } else if (command === "fontSize") {
      if (value === "remove" || !value) {
        document.execCommand("removeFormat", false, null);
        const fontSpans = editorRef.current.querySelectorAll('[style*="font-size"], font[size], font');
        fontSpans.forEach((el) => {
          el.style.fontSize = "";
          if (el.hasAttribute("size")) el.removeAttribute("size");
        });
      } else {
        try {
          document.execCommand("styleWithCSS", false, false);
        } catch {}
        document.execCommand("fontSize", false, "7");
        const fontEls = editorRef.current.querySelectorAll('font[size="7"], font[size], font, span[style*="-webkit-xxx-large"]');
        fontEls.forEach((el) => {
          const span = document.createDocumentFragment();
          const spanEl = document.createElement("span");
          spanEl.style.fontSize = value;
          spanEl.style.lineHeight = "1.2";
          spanEl.innerHTML = el.innerHTML;
          if (el.parentNode) {
            el.parentNode.replaceChild(spanEl, el);
          }
        });
      }
    } else if (command === "hiliteColor") {
      document.execCommand("hiliteColor", false, value || "#fef08a");
    } else {
      document.execCommand(command, false, value);
    }

    handleInput();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData?.getData("text/plain") || "";
    if (text) {
      document.execCommand("insertText", false, text);
    }
    handleInput();
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("bold");
          }}
          className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-md border border-gray-300 bg-white px-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("italic");
          }}
          className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-md border border-gray-300 bg-white px-2 text-sm italic text-gray-700 hover:bg-gray-50"
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("underline");
          }}
          className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-md border border-gray-300 bg-white px-2 text-sm underline text-gray-700 hover:bg-gray-50"
          title="Underline"
        >
          <UnderlineIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("hiliteColor", "#fef08a");
          }}
          className="inline-flex h-8 items-center justify-center rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-700 hover:bg-gray-50"
          title="Highlight"
        >
          <Highlighter className="h-4 w-4" />
        </button>
        <TextColorPicker onSelectColor={(colorHex) => applyFormat("foreColor", colorHex)} />
        <FontSizePicker onSelectSize={(sizeVal) => applyFormat("fontSize", sizeVal)} />
        <span className="mx-1 h-5 w-px bg-gray-300" aria-hidden="true" />
        {[
          { value: "left", label: "Left", icon: AlignLeft },
          { value: "center", label: "Center", icon: AlignCenter },
          { value: "right", label: "Right", icon: AlignRight },
          { value: "justify", label: "Justify", icon: AlignJustify },
        ].map((alignOption) => {
          const AlignIcon = alignOption.icon;
          return (
            <button
              key={alignOption.value}
              type="button"
              onClick={() => updateBlock(block.id, { align: alignOption.value })}
              className={`inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-md border px-2 text-xs font-semibold transition-colors ${
                (block.align || "left") === alignOption.value
                  ? "border-primary-300 bg-primary-50 text-primary-700"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
              title={`Align ${alignOption.value}`}
            >
              <AlignIcon className="h-4 w-4" />
            </button>
          );
        })}
      </div>
      <div
        ref={editorRef}
        contentEditable
        onPaste={handlePaste}
        onInput={handleInput}
        onBlur={handleInput}
        className={`w-full min-h-[64px] p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white ${
          block.type === "title" || block.type === "heading"
            ? "font-extrabold text-xl sm:text-2xl text-gray-900"
            : block.type === "subheading"
              ? "font-bold text-lg sm:text-xl text-gray-800"
              : "text-sm"
        }`}
        style={{ textAlign: block.align || "left" }}
      />
    </div>
  );
};

const ArticleForm = ({ article, onSave, onCancel, categoryOptions = DEFAULT_CATEGORY_OPTIONS }) => {
  const { user } = useAuth();
  const initialBlocks = getInitialBlocks(article);
  const textareaRefs = useRef({});

  const [blocks, setBlocks] = useState(initialBlocks);
  const [slug, setSlug] = useState(article?.slug || "");
  const defaultAuthorName = article?.author || (user?.fullName || user?.username || "Editorial Team");
  const [author, setAuthor] = useState(defaultAuthorName);
  const [coverImage, setCoverImage] = useState(getInitialCoverImage(article));
  const [thumbnailUrl, setThumbnailUrl] = useState(article?.thumbnail || "");
  const [articleCategories, setArticleCategories] = useState(
    article?.categories || (article?.category ? [article.category] : []),
  );
  const [isFeatured, setIsFeatured] = useState(article?.isFeatured || false);
  const [isBreaking, setIsBreaking] = useState(article?.isBreaking || false);
  const [uploadError, setUploadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { ads: adminAds } = useAdminAds();

  const addBlock = (type) => setBlocks((prev) => [...prev, createBlock(type)]);

  const addBlockAt = (index, type) => {
    const newBlock = createBlock(type);
    setBlocks((prev) => {
      const next = [...prev];
      next.splice(index, 0, newBlock);
      return next;
    });
  };

  const InsertBlockButton = ({ index }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
      const handleClickOutside = (event) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
          setIsOpen(false);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
      <div className="relative h-4 flex items-center justify-center group my-1" ref={dropdownRef}>
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-gray-100 group-hover:border-primary-200 transition-colors border-dashed" />
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border shadow-sm transition-all ${
            isOpen ? "bg-primary-600 border-primary-600 text-white rotate-45" : "bg-white border-gray-200 text-gray-400 hover:border-primary-400 hover:text-primary-600 scale-90 hover:scale-100"
          }`}
          title="Insert block here"
        >
          <Plus className="h-4 w-4" />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="absolute top-8 z-50 min-w-[240px] rounded-xl bg-white p-2 shadow-2xl ring-1 ring-black/5"
            >
              <p className="px-3 py-2 text-[10px] font-bold uppercase text-gray-400 tracking-wider">Insert Block Here</p>
              <div className="grid grid-cols-2 gap-1">
                {BLOCK_TYPES.map((bt) => {
                  const Icon = bt.icon;
                  return (
                    <button
                      key={bt.type}
                      type="button"
                      onClick={() => {
                        addBlockAt(index, bt.type);
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {bt.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const updateBlock = (blockId, patch) => {
    setBlocks((prev) => prev.map((block) => (block.id === blockId ? { ...block, ...patch } : block)));
  };

  const removeBlock = (blockId) => {
    setBlocks((prev) => prev.filter((block) => block.id !== blockId));
  };

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;

    const nextBlocks = [...blocks];
    const [moved] = nextBlocks.splice(index, 1);
    nextBlocks.splice(targetIndex, 0, moved);
    setBlocks(nextBlocks);
  };

  const wrapSelectionInBlock = (blockId, before, after) => {
    const textarea = textareaRefs.current[blockId];
    if (!textarea) return;

    const currentValue = textarea.value || "";
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const hasSelection = end > start;

    if (hasSelection) {
      const selectedText = currentValue.slice(start, end);
      const insertion = `${before}${selectedText}${after}`;
      const nextValue = currentValue.slice(0, start) + insertion + currentValue.slice(end);
      updateBlock(blockId, { content: nextValue });

      requestAnimationFrame(() => {
        const nextTextarea = textareaRefs.current[blockId];
        if (!nextTextarea) return;

        nextTextarea.focus();
        const selectionStart = start + before.length;
        const selectionEnd = selectionStart + selectedText.length;
        nextTextarea.setSelectionRange(selectionStart, selectionEnd);
      });
    } else if (currentValue.trim()) {
      // If no text is highlighted, apply color to the entire block text
      const nextValue = `${before}${currentValue}${after}`;
      updateBlock(blockId, { content: nextValue });
    }
  };

  const applyBoldFormatting = (blockId) => {
    wrapSelectionInBlock(blockId, "**", "**");
  };

  const applyItalicFormatting = (blockId) => {
    wrapSelectionInBlock(blockId, "{i}", "{/i}");
  };

  const applyUnderlineFormatting = (blockId) => {
    wrapSelectionInBlock(blockId, "{u}", "{/u}");
  };

  const applyHighlightFormatting = (blockId) => {
    wrapSelectionInBlock(blockId, "{mark}", "{/mark}");
  };

  const applyColorFormatting = (blockId, colorHex) => {
    const textarea = textareaRefs.current[blockId];
    if (!textarea) return;

    const currentValue = textarea.value || "";
    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const hasSelection = end > start;

    if (hasSelection) {
      let selectedText = currentValue.slice(start, end);
      // Remove any previous color tags inside the selected text
      selectedText = selectedText.replace(/\{color:[^}]+\}/gi, "").replace(/\{\/color\}/gi, "");
      const insertion = `{color:${colorHex}}${selectedText}{/color}`;
      const nextValue = currentValue.slice(0, start) + insertion + currentValue.slice(end);
      updateBlock(blockId, { content: nextValue });

      requestAnimationFrame(() => {
        const nextTextarea = textareaRefs.current[blockId];
        if (!nextTextarea) return;

        nextTextarea.focus();
        const selectionStart = start;
        const selectionEnd = start + insertion.length;
        nextTextarea.setSelectionRange(selectionStart, selectionEnd);
      });
    } else if (currentValue.trim()) {
      // Remove any previous color tags from the block text before applying the new color
      const cleanValue = currentValue.replace(/\{color:[^}]+\}/gi, "").replace(/\{\/color\}/gi, "");
      const nextValue = `{color:${colorHex}}${cleanValue}{/color}`;
      updateBlock(blockId, { content: nextValue });
    }
  };

  const setBlockAlignment = (blockId, align) => {
    updateBlock(blockId, { align });
  };

  const applyFileToBlock = async (blockId, file, targetField = "url") => {
    if (!file || !file.type.startsWith("image/")) {
      setUploadError("Please choose a valid image file.");
      return;
    }

    try {
      setUploadError("");
      const result = await uploadImageFile(file);
      updateBlock(blockId, { [targetField]: result.url });
    } catch (error) {
      setUploadError(error.message || "Failed to upload image.");
    }
  };

  const DropUpload = ({ blockId, targetField, label, previewUrl, previewAlt, onUploaded, generateThumbnail = false, thumbnailPreviewUrl }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [localError, setLocalError] = useState("");
    const fileInputRef = useRef(null);

    const handleFileUpload = async (file, inputTarget) => {
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        const msg = "Please choose a valid image file.";
        setLocalError(msg);
        setUploadError(msg);
        if (inputTarget) inputTarget.value = "";
        return;
      }

      try {
        setIsUploading(true);
        setLocalError("");
        setUploadError("");

        if (onUploaded) {
          const result = await uploadImageFile(file, generateThumbnail);
          onUploaded(result.url, result.thumbnailUrl);
        } else {
          await applyFileToBlock(blockId, file, targetField);
        }
      } catch (error) {
        const errMsg = error.message || "Failed to upload image.";
        setLocalError(errMsg);
        setUploadError(errMsg);
      } finally {
        setIsUploading(false);
        if (inputTarget) inputTarget.value = "";
      }
    };

    const handleDrop = async (event) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      await handleFileUpload(file);
    };

    return (
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        className={`rounded-xl border border-dashed ${isDragging ? "border-primary-500 bg-primary-50" : "border-gray-300 bg-gray-50"} p-4 sm:p-5 min-h-[160px] sm:min-h-[140px] flex flex-col justify-between cursor-pointer hover:border-primary-400 transition-colors`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <label className="block text-sm font-medium text-gray-800 mb-1 pointer-events-none">{label}</label>
            <p className="text-xs text-gray-500 leading-relaxed pointer-events-none">
              Tap anywhere or press Choose File to upload image.
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(event) => handleFileUpload(event.target.files?.[0], event.target)}
          className="hidden"
        />

        {isUploading ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-primary-600 font-medium py-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
            <span>Uploading image, please wait...</span>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 active:scale-95 transition-all cursor-pointer"
            >
              Choose File
            </button>
            <span className="text-xs text-gray-500 truncate">
              {previewUrl ? "Image chosen" : "No file chosen"}
            </span>
          </div>
        )}

        {localError && (
          <div className="mt-2 text-xs text-red-600 font-semibold bg-red-50 p-2 rounded-lg border border-red-200">
            {localError}
          </div>
        )}

        {previewUrl && (
          <div className="mt-4 flex flex-col sm:flex-row gap-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex-1 overflow-hidden rounded-xl bg-white border border-gray-200">
              <p className="text-[9px] font-bold text-gray-400 uppercase p-1 bg-gray-50 border-b">Original Cover</p>
              <img
                src={previewUrl}
                alt={previewAlt}
                className="w-full h-48 sm:h-40 object-cover"
                onError={handleImageError}
              />
            </div>
            {generateThumbnail && (
              <div className="w-full sm:w-48 overflow-hidden rounded-xl bg-white border border-gray-200">
                <p className="text-[9px] font-bold text-gray-400 uppercase p-1 bg-gray-50 border-b">Social Thumbnail</p>
                {thumbnailPreviewUrl ? (
                  <img
                    src={thumbnailPreviewUrl}
                    alt="Thumbnail preview"
                    className="w-full h-48 sm:h-40 object-cover"
                    onError={handleImageError}
                  />
                ) : (
                  <div className="w-full h-48 sm:h-40 bg-gray-100 flex items-center justify-center text-[10px] text-gray-400 text-center px-4">
                    Wait for upload to see thumbnail
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const applyVideoToBlock = async (blockId, file) => {
    if (!file || !file.type.startsWith("video/")) {
      setUploadError("Please choose a valid video file (MP4, WebM, MOV).");
      return;
    }

    try {
      setUploadError("");
      const result = await uploadVideoFile(file);
      updateBlock(blockId, { url: result.url });
    } catch (error) {
      setUploadError(error.message || "Failed to upload video.");
    }
  };

  const DropVideoUpload = ({ blockId, previewUrl }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const videoInputRef = useRef(null);

    const handleFileUpload = async (file, inputTarget) => {
      if (!file) return;
      if (!file.type.startsWith("video/")) {
        setUploadError("Please choose a valid video file (MP4, WebM, MOV).");
        if (inputTarget) inputTarget.value = "";
        return;
      }

      try {
        setIsUploading(true);
        setUploadError("");
        await applyVideoToBlock(blockId, file);
      } catch (error) {
        setUploadError(error.message || "Failed to upload video.");
      } finally {
        setIsUploading(false);
        if (inputTarget) inputTarget.value = "";
      }
    };

    const handleDrop = async (event) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      await handleFileUpload(file);
    };

    return (
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!isUploading) videoInputRef.current?.click();
        }}
        className={`rounded-xl border border-dashed ${isDragging ? "border-primary-500 bg-primary-50" : "border-gray-300 bg-gray-50"} p-4 sm:p-5 min-h-[140px] flex flex-col justify-between cursor-pointer hover:border-primary-400 transition-colors`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700">
            <Video className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <label className="block text-sm font-medium text-gray-800 mb-1 pointer-events-none">
              Upload Video File (MP4, WebM, MOV)
            </label>
            <p className="text-xs text-gray-500 leading-relaxed pointer-events-none">
              Drag & drop video file here or tap to select from device.
            </p>
          </div>
        </div>

        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          disabled={isUploading}
          onChange={(event) => handleFileUpload(event.target.files?.[0], event.target)}
          className="hidden"
        />

        {isUploading ? (
          <p className="mt-2 text-xs font-semibold text-primary-600 animate-pulse">Uploading video file...</p>
        ) : (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                videoInputRef.current?.click();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 active:scale-95 transition-all cursor-pointer"
            >
              Choose Video
            </button>
            <span className="text-xs text-gray-500 truncate">
              {previewUrl ? "Video chosen" : "No video chosen"}
            </span>
          </div>
        )}

        {previewUrl && (
          <div className="mt-4 overflow-hidden rounded-xl bg-black border border-gray-200" onClick={(e) => e.stopPropagation()}>
            <video src={previewUrl} controls className="w-full max-h-64 object-contain" />
          </div>
        )}
      </div>
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    const normalizedImages = extractImagesFromBlocks(blocks);
    const generatedSummary = inferSummaryFromBlocks(blocks);
    const generatedContent = toContentHtml(
      blocks.filter((block) => block.type !== "image" && block.type !== "ad"),
    );
    const inferredTitle = inferTitleFromBlocks(blocks);

    try {
      setSaveError("");
      setIsSaving(true);

      await onSave({
        blocks,
        title: inferredTitle,
        summary: generatedSummary,
        content: generatedContent,
        images: normalizedImages,
        image: coverImage,
        thumbnail: thumbnailUrl,
        categories: articleCategories,
        author: article?.author || "Editorial Team",
        readTime: article?.readTime || 5,
        tags: article?.tags || [],
        isFeatured,
        isBreaking,
        id: article ? article.id : Date.now(),
        date: article ? article.date : new Date().toISOString(),
        views: article ? article.views : 0,
        slug: slug.trim() || inferredTitle.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, ""),
      });
    } catch (error) {
      setSaveError(error?.message || "Failed to save article. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4 safe-area-top safe-area-bottom"
    >
      <div className="bg-white rounded-lg px-4 pb-4 pt-0 sm:px-6 sm:pb-6 sm:pt-0 max-w-4xl w-full max-h-[92dvh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="sticky top-0 z-40 -mx-4 sm:-mx-6 border-b border-gray-200 bg-white/95 px-4 py-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.05)] backdrop-blur supports-[backdrop-filter]:bg-white/90 sm:px-6 sm:py-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                  {article ? "Edit Article" : "Add News"}
                </p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-sm transition-all hover:border-gray-300 hover:bg-gray-50 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Categories (Select one or more)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 border border-gray-300 rounded-lg bg-white">
                  {categoryOptions.map((category) => (
                    <label key={category.value} className="flex items-center space-x-2 cursor-pointer p-1 hover:bg-gray-50 rounded">
                      <input
                        type="checkbox"
                        value={category.value}
                        checked={articleCategories.includes(category.value)}
                        onChange={(e) => {
                          const value = e.target.value;
                          setArticleCategories(prev => 
                            e.target.checked 
                              ? [...prev, value]
                              : prev.filter(c => c !== value)
                          );
                        }}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700">{category.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsFeatured((prev) => !prev)}
                  className={`tap-target inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium border transition-colors ${
                    isFeatured
                      ? "bg-yellow-100 border-yellow-300 text-yellow-900"
                      : "bg-white border-gray-300 text-gray-600"
                  }`}
                >
                  Featured
                </button>
                <button
                  type="button"
                  onClick={() => setIsBreaking((prev) => !prev)}
                  className={`tap-target inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium border transition-colors ${
                    isBreaking
                      ? "bg-red-100 border-red-300 text-red-900"
                      : "bg-white border-gray-300 text-gray-600"
                  }`}
                >
                  Breaking News
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Author / Contributor Name</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Editorial Team"
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Defaults to 'Editorial Team' if left blank.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Article Slug (URL Path)</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="example-article-slug"
                disabled={!!article}
                className={`w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white ${!!article ? "bg-gray-100 cursor-not-allowed text-gray-500" : ""}`}
              />
              <p className="text-[10px] text-gray-500 mt-1">
                {!!article ? "Slug cannot be changed after creation to maintain URL stability." : "Enter a unique, URL-safe slug for this article (e.g., 'kannada-news-today')."}
              </p>
            </div>
          </div>

          {uploadError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {uploadError}
            </div>
          )}

          {saveError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {saveError}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-4">
            <label className="block text-sm font-medium text-gray-700">Cover image</label>
            <DropUpload
              blockId="cover-image"
              targetField="url"
              label="Upload cover image"
              previewUrl={coverImage}
              previewAlt="Article cover preview"
              generateThumbnail={true}
              thumbnailPreviewUrl={thumbnailUrl}
              onUploaded={(url, thumb) => {
                setCoverImage(url);
                if (thumb) setThumbnailUrl(thumb);
              }}
            />
            <p className="text-xs text-gray-500">
              This image is used as the top cover on the News page. Body images should be added using Image blocks below.
            </p>
          </div>
          <div>
            <div className="sticky top-11 sm:top-12 z-30 -mx-4 sm:-mx-6 border-b border-slate-200/80 bg-slate-50/95 px-4 py-3 shadow-[0_8px_20px_rgba(15,23,42,0.04)] backdrop-blur supports-[backdrop-filter]:bg-slate-50/85 sm:px-6">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <label className="flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-700">
                  <span className="h-2 w-2 rounded-full bg-primary-500" />
                  Content Builder
                </label>
                {BLOCK_TYPES.map((blockType) => {
                  const Icon = blockType.icon;
                  return (
                    <button
                      key={blockType.type}
                      type="button"
                      onClick={() => addBlock(blockType.type)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-white px-3 py-2 text-xs font-medium text-primary-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:bg-primary-50 hover:shadow-md tap-target"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {blockType.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Tip: select text in a heading/paragraph, then use the format icons.
              </p>
            </div>

            {blocks.length === 0 ? (
              <div className="border border-dashed border-gray-300 rounded-lg p-6 text-center text-gray-500 bg-gray-50">
                <p className="font-medium">Empty page created</p>
                <p className="text-sm mt-1">Click any block button above to start writing.</p>
              </div>
            ) : (
              <div className="space-y-1">
                <InsertBlockButton index={0} />
                {blocks.map((block, index) => (
                  <React.Fragment key={block.id}>
                    <div className="border border-gray-200 rounded-lg p-3 bg-white hover:border-primary-200 transition-colors shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="bg-gray-100 p-1.5 rounded text-gray-500">
                             {(() => {
                               const bt = BLOCK_TYPES.find(b => b.type === block.type);
                               const Icon = bt?.icon || Type;
                               return <Icon className="h-3 w-3" />;
                             })()}
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{block.type}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveBlock(index, -1)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors" title="Move up">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => moveBlock(index, 1)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors" title="Move down">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <div className="w-px h-3 bg-gray-100 mx-1" />
                          <button type="button" onClick={() => removeBlock(block.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors" title="Delete block">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                    {(block.type === "title" || block.type === "heading" || block.type === "subheading" || block.type === "paragraph") && (
                      <RichBlockEditor block={block} updateBlock={updateBlock} />
                    )}

                    {block.type === "image" && (
                      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-4">
                        <input
                          type="text"
                          value={block.caption || ""}
                          onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          placeholder="Image caption (optional)"
                        />
                        <DropUpload
                          blockId={block.id}
                          targetField="url"
                          label="Upload article image"
                          previewUrl={block.url}
                          previewAlt="Article block preview"
                        />
                      </div>
                    )}

                    {block.type === "video" && (
                      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-4">
                        <input
                          type="text"
                          value={block.url || ""}
                          onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white text-sm"
                          placeholder="Video URL (e.g. https://.../video.mp4) or upload file below"
                        />
                        <input
                          type="text"
                          value={block.caption || ""}
                          onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white text-sm"
                          placeholder="Video caption (optional)"
                        />
                        <DropVideoUpload blockId={block.id} previewUrl={block.url} />
                      </div>
                    )}

                    {block.type === "youtube" && (
                      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-4">
                        <label className="block text-sm font-medium text-gray-700">YouTube URL</label>
                        <input
                          type="url"
                          value={block.url || ""}
                          onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
                        />
                        {block.url && (
                          <div className="mt-2">
                            <a
                              href={block.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-2 text-primary-600 hover:underline"
                            >
                              <ExternalLink size={14} />
                              <span>Open in YouTube</span>
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {block.type === "ad" && (
                      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-3 sm:p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={block.label || ""}
                            onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            placeholder="Advertisement label"
                          />
                          <input
                            type="text"
                            value={block.size || ""}
                            onChange={(e) => updateBlock(block.id, { size: e.target.value })}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            placeholder="Ad size e.g. 300x250"
                          />
                        </div>
                        <input
                          type="url"
                          value={block.linkUrl || ""}
                          onChange={(e) => updateBlock(block.id, { linkUrl: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          placeholder="Target link (optional)"
                        />
                        <input
                          type="text"
                          value={block.alt || ""}
                          onChange={(e) => updateBlock(block.id, { alt: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          placeholder="Alt text (optional)"
                        />
                        {adminAds && adminAds.length > 0 ? (
                          <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">Select existing advertisement</label>
                            <select
                              value={block.adId || ""}
                              onChange={(e) => updateBlock(block.id, { adId: e.target.value })}
                              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            >
                              <option value="">-- Choose an advertisement --</option>
                              {adminAds.map((ad) => (
                                <option key={ad.id} value={ad.id}>
                                  {ad.title || `Ad ${ad.id}`} {ad.size ? `• ${ad.size.join ? ad.size.join(',') : ad.size}` : ''}
                                </option>
                              ))}
                            </select>

                            {/* Preview selected ad */}
                            {block.adId && (() => {
                              const matched = adminAds.find(a => String(a.id) === String(block.adId));
                              if (matched) {
                                return (
                                  <div className="mt-2 overflow-hidden rounded-xl bg-white border border-gray-200">
                                    {matched.type === 'image' && matched.imageUrl ? (
                                      <img src={matched.imageUrl} alt={matched.title || 'Ad'} className="w-full h-48 sm:h-40 object-cover" />
                                    ) : (
                                      <div className="p-4 text-sm text-neutral-600">{matched.title}</div>
                                    )}
                                  </div>
                                );
                              }
                              return null;
                            })()}
                          </div>
                        ) : (
                          <DropUpload
                            blockId={block.id}
                            targetField="imageUrl"
                            label="Upload ad image"
                            previewUrl={block.imageUrl}
                            previewAlt={block.alt || block.label || "Advertisement"}
                          />
                        )}
                      </div>
                    )}
                    </div>
                    <InsertBlockButton index={index + 1} />
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Images from blocks</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
              {extractImagesFromBlocks(blocks).map((img, index) => (
                <div key={`${img}-${index}`} className="relative border rounded-lg overflow-hidden bg-gray-50">
                  <img src={img} alt={`Preview ${index + 1}`} className="w-full h-24 object-cover" onError={handleImageError} />
                </div>
              ))}

              {extractImagesFromBlocks(blocks).length === 0 && (
                <div className="col-span-full rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                  Add an image block to see extracted previews here.
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700"
            >
              {isSaving ? "Saving..." : "Save Article"}
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

export function ArticleManager() {
  const { user } = useAuth();
  const articleOptions = useMemo(() => {
    if (user && user.role === "area_manager") {
      return {
        createdById: user.id,
        author: user.fullName || user.username || user.email,
        myArticlesOnly: "true",
      };
    }
    return {};
  }, [user]);

  const { articles, refetch } = useArticles(articleOptions);
  const { categories: categoryMap } = useCategories();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [filteredArticles, setFilteredArticles] = useState([]);
  const [filter, setFilter] = useState("all");
  const [newsTypeFilter, setNewsTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const pageSize = 8;

  const categoryOptions = useMemo(() => {
    const dynamicOptions = Object.values(categoryMap || {})
      .sort((left, right) => String(left.slug).localeCompare(String(right.slug)))
      .map((category) => ({
        value: category.slug,
        label: category.localName || category.englishName || category.slug,
      }));

    return [
      { value: "all", label: "All Categories" },
      ...dynamicOptions,
    ];
  }, [categoryMap]);

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();

    const nextArticles = articles.filter((article) => {
      const matchesCategory = filter === "all" || article.category === filter;
      if (!matchesCategory) return false;

      if (newsTypeFilter === "breaking" && !article.isBreaking) return false;
      if (newsTypeFilter === "featured" && !article.isFeatured) return false;

      if (!query) return true;

      const haystack = [
        article.title,
        article.summary,
        article.author,
        ...(article.tags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    setFilteredArticles(nextArticles);
  }, [articles, filter, newsTypeFilter, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, newsTypeFilter, searchQuery]);

  useEffect(() => {
    setSelectedIds([]);
  }, [filter, newsTypeFilter, searchQuery, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const pageStart = (safeCurrentPage - 1) * pageSize;
  const paginatedArticles = filteredArticles.slice(pageStart, pageStart + pageSize);
  const paginatedArticleIds = paginatedArticles.map((article) => article.id);
  const allCurrentPageSelected =
    paginatedArticleIds.length > 0 &&
    paginatedArticleIds.every((id) => selectedIds.includes(id));

  const toggleArticleSelection = (articleId) => {
    setSelectedIds((prev) =>
      prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [...prev, articleId],
    );
  };

  const toggleSelectCurrentPage = () => {
    setSelectedIds((prev) => {
      if (allCurrentPageSelected) {
        return prev.filter((id) => !paginatedArticleIds.includes(id));
      }

      return [...new Set([...prev, ...paginatedArticleIds])];
    });
  };

  const runBulkBreakingAction = async (shouldBeBreaking) => {
    if (selectedIds.length === 0) return;

    const updates = selectedIds.map(async (articleId) => {
      const article = articles.find((item) => item.id === articleId);
      if (!article) return;

      const response = await adminFetch(`${API_BASE_URL}/articles/${articleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...article,
          isBreaking: shouldBeBreaking,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update article ${articleId}`);
      }
    });

    await Promise.all(updates);
    setSelectedIds([]);
    if (refetch) refetch();
  };

  const runBulkFeaturedAction = async (shouldBeFeatured) => {
    if (selectedIds.length === 0) return;

    const updates = selectedIds.map(async (articleId) => {
      const article = articles.find((item) => item.id === articleId);
      if (!article) return;

      const response = await adminFetch(`${API_BASE_URL}/articles/${articleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...article,
          isFeatured: shouldBeFeatured,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update article ${articleId}`);
      }
    });

    await Promise.all(updates);
    setSelectedIds([]);
    if (refetch) refetch();
  };

  const deleteSelectedArticles = async () => {
    if (selectedIds.length === 0) return;

    const result = await Swal.fire({
      title: `Delete ${selectedIds.length} Article(s)?`,
      text: `Are you sure you want to delete the ${selectedIds.length} selected news article(s)?`,
      icon: "warning",
      width: "350px",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      customClass: {
        popup: "rounded-2xl p-4 text-sm shadow-2xl",
      },
    });

    if (!result.isConfirmed) return;

    await Promise.all(
      selectedIds.map((articleId) =>
        adminFetch(`${API_BASE_URL}/articles/${articleId}`, {
          method: "DELETE",
        }),
      ),
    );

    setFilteredArticles((prev) => prev.filter((item) => !selectedIds.includes(item.id)));
    setSelectedIds([]);
    if (refetch) refetch();

    Swal.fire({
      title: "Deleted!",
      text: `${selectedIds.length} article(s) deleted.`,
      icon: "success",
      width: "300px",
      timer: 1800,
      showConfirmButton: false,
      customClass: {
        popup: "rounded-2xl p-4 text-sm shadow-xl",
      },
    });
  };

  const handleAddNewsClick = () => {
    if (user && user.role === "area_manager") {
      const status = (user.accountStatus || "").toLowerCase();
      if (status === "inactive" || status === "disabled" || status === "pending" || status === "rejected") {
        Swal.fire({
          title: "Account Inactive!",
          text: "Your Area Manager account is currently inactive.",
          icon: "warning",
          width: "350px",
          confirmButtonColor: "#7c3aed",
          customClass: {
            popup: "rounded-2xl p-4 text-sm shadow-2xl",
          },
        });
        return;
      }
    }
    setShowAddForm(true);
  };

  return (
    <div className="min-h-screen bg-background p-3 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary-900">News</h1>
            <p className="text-neutral-600">Create, edit, and delete newspaper News.</p>
          </div>
          <button
            onClick={handleAddNewsClick}
            className="flex items-center justify-center px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add News
          </button>
        </div>

        <div className="bg-white rounded-lg border border-primary-100 p-4 mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="lg:col-span-2">
              <label className="text-sm font-medium text-neutral-700 block mb-1">
                Search Articles
              </label>
              <div className="relative">
                <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, summary, author, or tags"
                  className="w-full pl-9 pr-3 py-2 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-700 block mb-1">
                Filter by Category
              </label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full px-3 py-2 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              >
                {categoryOptions.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-sm text-neutral-500 mt-3">
            Showing {filteredArticles.length} of {articles.length} articles
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectCurrentPage}
              className="px-3 py-1.5 text-sm rounded-lg border border-primary-200 text-primary-700 hover:bg-primary-50"
            >
              {allCurrentPageSelected ? "Unselect page" : "Select page"}
            </button>
            <button
              type="button"
              onClick={() => runBulkBreakingAction(true)}
              disabled={selectedIds.length === 0}
              className="px-3 py-1.5 text-sm rounded-lg border border-primary-200 text-primary-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-50"
            >
              Mark breaking
            </button>
            <button
              type="button"
              onClick={() => runBulkBreakingAction(false)}
              disabled={selectedIds.length === 0}
              className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Remove breaking
            </button>
            <button
              type="button"
              onClick={() => setNewsTypeFilter((prev) => (prev === "breaking" ? "all" : "breaking"))}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                newsTypeFilter === "breaking"
                  ? "bg-red-600 text-white border-red-600 font-semibold shadow-sm"
                  : "border-red-200 text-red-700 hover:bg-red-50"
              }`}
            >
              Breaking {newsTypeFilter === "breaking" ? "✓" : ""}
            </button>
            <button
              type="button"
              onClick={() => setNewsTypeFilter((prev) => (prev === "featured" ? "all" : "featured"))}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                newsTypeFilter === "featured"
                  ? "bg-amber-500 text-white border-amber-500 font-semibold shadow-sm"
                  : "border-amber-200 text-amber-700 hover:bg-amber-50"
              }`}
            >
              Featured {newsTypeFilter === "featured" ? "✓" : ""}
            </button>
            <button
              type="button"
              onClick={deleteSelectedArticles}
              disabled={selectedIds.length === 0}
              className="px-3 py-1.5 text-sm rounded-lg border border-red-300 text-red-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-50"
            >
              Delete selected
            </button>
            <span className="text-xs text-gray-500">{selectedIds.length} selected</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {paginatedArticles.map((article) => (
            <motion.div
              key={article.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col group relative"
            >
              <div className="absolute top-2 left-2 z-10">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(article.id)}
                  onChange={() => toggleArticleSelection(article.id)}
                  className="rounded-sm border-gray-300 text-primary-600 focus:ring-primary-500 h-4 w-4 shadow-sm"
                />
              </div>

              <div className="absolute top-2 right-2 z-10 flex flex-col gap-1 items-end">
                {article.isBreaking && (
                  <span className="px-2 py-0.5 text-[8px] font-black uppercase tracking-tighter bg-red-500 text-white rounded shadow-lg border border-red-400">
                    Breaking
                  </span>
                )}
                {article.isFeatured && (
                  <span className="px-2 py-0.5 text-[8px] font-black uppercase bg-yellow-400 text-yellow-900 rounded shadow-lg border border-yellow-300">
                    Featured
                  </span>
                )}
              </div>

              {(article.images?.[0] || article.image) && (
                <div className="h-32 bg-gray-100 overflow-hidden relative">
                  <img
                    src={article.images?.[0] || article.image}
                    alt={stripFormatting(article.title)}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    onError={handleImageError}
                  />
                </div>
              )}

              <div className="p-3 flex flex-col flex-1">
                <h3 className="font-bold text-xs text-gray-900 mb-1 line-clamp-2 leading-tight group-hover:text-primary-600 transition-colors min-h-[2rem]"><FormattedText text={article.title} /></h3>

                {article.author && (
                  <div className="text-[10px] text-purple-700 font-bold mb-2 truncate">
                    By: {article.author}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-gray-50 mt-auto">
                  <button
                    onClick={() => setEditingArticle(article)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors font-bold text-[10px] uppercase"
                    title="Edit"
                  >
                    <Edit className="h-3 w-3" />
                    Edit
                  </button>
                  <div className="w-px h-3 bg-gray-100 mx-1" />
                  <button
                    onClick={async () => {
                      const result = await Swal.fire({
                        title: "Delete Article?",
                        text: "Are you sure you want to delete this article?",
                        icon: "warning",
                        width: "350px",
                        showCancelButton: true,
                        confirmButtonColor: "#dc2626",
                        cancelButtonColor: "#6b7280",
                        confirmButtonText: "Yes, delete",
                        cancelButtonText: "Cancel",
                        customClass: {
                          popup: "rounded-2xl p-4 text-sm shadow-2xl",
                        },
                      });

                      if (result.isConfirmed) {
                        await adminFetch(`${API_BASE_URL}/articles/${article.id}`, { method: "DELETE" });
                        setFilteredArticles((prev) => prev.filter((item) => item.id !== article.id));
                        if (refetch) refetch();

                        Swal.fire({
                          title: "Deleted!",
                          text: "The article has been deleted.",
                          icon: "success",
                          width: "300px",
                          timer: 1800,
                          showConfirmButton: false,
                          customClass: {
                            popup: "rounded-2xl p-4 text-sm shadow-xl",
                          },
                        });
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors font-bold text-[10px] uppercase"
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                    Del
                  </button>
                  <div className="w-px h-3 bg-gray-100 mx-1" />
                  <a
                    href={`/article/${article.slug || article.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-bold text-[10px] uppercase whitespace-nowrap"
                    title={`View Article (${article.views || 0} views)`}
                  >
                    <Eye className="h-3 w-3" />
                    Views ({article.views || 0})
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredArticles.length > 0 && (
          <div className="mt-8 flex items-center justify-center gap-6 sm:gap-10 py-4">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={safeCurrentPage === 1}
              className="px-4 py-2 bg-white border border-gray-200 hover:border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
            >
              <ChevronLeft className="h-4 w-4 text-gray-500" />
              Back
            </button>

            <div className="text-center min-w-[80px]">
              <div className="text-sm sm:text-base font-semibold text-gray-700">
                {safeCurrentPage} of {totalPages}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={safeCurrentPage === totalPages}
              className="px-4 py-2 bg-white border border-gray-200 hover:border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-gray-200"
            >
              Next
              <ChevronRight className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        )}

        {showAddForm && (
          <ArticleForm
            categoryOptions={categoryOptions.filter((category) => category.value !== "all")}
            onSave={async (articleData) => {
              const response = await adminFetch(`${API_BASE_URL}/articles`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(articleData),
              });

              if (!response.ok) {
                let message = "Unable to save article.";
                try {
                  const payload = await response.json();
                  if (payload?.error) message = payload.error;
                } catch {
                  // keep fallback message
                }
                throw new Error(message);
              }

              setShowAddForm(false);
              window.location.reload();
            }}
            onCancel={() => setShowAddForm(false)}
          />
        )}

        {editingArticle && (
          <ArticleForm
            article={editingArticle}
            categoryOptions={categoryOptions.filter((category) => category.value !== "all")}
            onSave={async (articleData) => {
              const response = await adminFetch(`${API_BASE_URL}/articles/${articleData.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(articleData),
              });

              if (!response.ok) {
                let message = "Unable to update article.";
                try {
                  const payload = await response.json();
                  if (payload?.error) message = payload.error;
                } catch {
                  // keep fallback message
                }
                throw new Error(message);
              }

              setEditingArticle(null);
              window.location.reload();
            }}
            onCancel={() => setEditingArticle(null)}
          />
        )}
      </div>
    </div>
  );
}

export default ArticleManager;

