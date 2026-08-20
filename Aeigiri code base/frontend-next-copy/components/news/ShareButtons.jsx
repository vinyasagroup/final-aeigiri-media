"use client";

import { motion } from "framer-motion";
import {
  Facebook,
  MessageCircle,
  Send,
  Linkedin,
  Link as LinkIcon,
} from "lucide-react";

const ShareButtons = ({ article, showLabels = false, className = "" }) => {
  const safeSlug = article?.slug || "";
  const shareUrl = safeSlug
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/article/${safeSlug}`
    : typeof window !== "undefined" ? window.location.href : "";
  const shareTitle = article?.title || "News Article";
  const shareSummary = article?.summary || "";

  // Connect with us links
  const socialLinks = [
    { platform: "Facebook", url: "https://www.facebook.com/share/1FZwVKW4Js/?mibextid=wwXIfr" },
    { platform: "Instagram", url: "https://www.instagram.com/aeigirimedia/" },
    { platform: "YouTube", url: "https://youtube.com/@aeigirimedia?si=3X8G2tj1l7Eo2e3V" }
  ];

  // For WhatsApp and Telegram, we now rely on server-side meta tags 
  // to automatically generate the rich preview (image, title, summary).
  const fullShareText = shareUrl;

  const shareLinks = [
    {
      name: "Facebook",
      icon: Facebook,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      color: "hover:text-blue-600 hover:bg-blue-50",
      label: "Facebook",
    },
    {
      name: "WhatsApp",
      icon: MessageCircle,
      url: `https://api.whatsapp.com/send?text=${encodeURIComponent(fullShareText)}`,
      color: "hover:text-green-600 hover:bg-green-50",
      label: "WhatsApp",
    },
    {
      name: "Telegram",
      icon: Send,
      url: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(fullShareText)}`,
      color: "hover:text-sky-500 hover:bg-sky-50",
      label: "Telegram",
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      color: "hover:text-blue-700 hover:bg-blue-50",
      label: "LinkedIn",
    },
  ];

  const openShareLink = (url) => {
    const newWindow = window.open(url, "_blank", "noopener,noreferrer");
    if (!newWindow) {
      window.location.href = url;
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      window.alert("Article link copied to clipboard.");
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      window.alert("Article link copied to clipboard.");
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {shareLinks.map((social) => {
        const IconComponent = social.icon;
        return (
          <motion.button
            key={social.name}
            type="button"
            onClick={() => openShareLink(social.url)}
            className={`px-3 py-2 text-neutral-600 ${social.color} rounded-lg border border-neutral-100 transition-all duration-200 flex items-center space-x-2 min-h-[44px]`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            aria-label={`Share on ${social.name}`}
          >
            <IconComponent size={18} className="flex-shrink-0" />
            {showLabels && <span className="text-sm font-medium">{social.label}</span>}
          </motion.button>
        );
      })}

      <motion.button
        type="button"
        onClick={handleCopyLink}
        className="px-3 py-2 text-neutral-600 hover:text-neutral-800 hover:bg-neutral-50 rounded-lg border border-neutral-100 transition-all duration-200 flex items-center space-x-2 min-h-[44px]"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        aria-label="Copy link"
      >
        <LinkIcon size={18} className="flex-shrink-0" />
        {showLabels && <span className="text-sm font-medium">Copy Link</span>}
      </motion.button>
    </div>
  );
};

export default ShareButtons;
