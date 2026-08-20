export const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const stripFormatting = (value = "") => {
  if (!value || typeof value !== "string") return "";
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/\{color:[^}]+\}/gi, "")
    .replace(/\{\/color\}/gi, "")
    .replace(/\{[a-z/]+\}/gi, "")
    .replace(/\*\*/g, "")
    .trim();
};

export const formatInlineTextToHtml = (value = "", options = {}) => {
  if (!value) return "";

  let html = String(value);

  if (options.ignoreColor) {
    // Strip {color:...} and {/color} tags
    html = html.replace(/\{color:[^}]+\}/gi, "");
    html = html.replace(/\{\/color\}/gi, "");
    // Remove color styles from style attributes
    html = html.replace(/style="([^"]*)"/gi, (match, styleContent) => {
      const cleanedStyle = styleContent.replace(/color\s*:\s*[^;]+;?/gi, "").trim();
      return cleanedStyle ? `style="${cleanedStyle}"` : "";
    });
  } else {
    // Convert closed color tags: {color:#hex}text{/color} -> <span style="color:#hex">text</span>
    html = html.replace(/\{color:([^}]+)\}([\s\S]*?)\{\/color\}/gi, '<span style="color: $1">$2</span>');
    // Convert unclosed color tags: {color:#hex}text -> <span style="color:#hex">text</span>
    html = html.replace(/\{color:([^}]+)\}([\s\S]*)/gi, '<span style="color: $1">$2</span>');
  }

  // Convert closed size tags: {size:32px}text{/size} -> <span style="font-size: 32px">text</span>
  html = html.replace(/\{size:([^}]+)\}([\s\S]*?)\{\/size\}/gi, '<span style="font-size: $1">$2</span>');
  html = html.replace(/\{size:([^}]+)\}([\s\S]*)/gi, '<span style="font-size: $1">$2</span>');

  // Convert <font style="..."> to <span style="...">
  html = html.replace(/<font\s+style="([^"]+)">([\s\S]*?)<\/font>/gi, '<span style="$1">$2</span>');

  // Convert font size attributes fallback: <font size="7"> -> <span style="font-size: 32px">
  html = html.replace(/<font\s+size=["']?7["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 32px">$1</span>');
  html = html.replace(/<font\s+size=["']?6["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 28px">$1</span>');
  html = html.replace(/<font\s+size=["']?5["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 24px">$1</span>');
  html = html.replace(/<font\s+size=["']?4["']?>([\s\S]*?)<\/font>/gi, '<span style="font-size: 18px">$1</span>');
  html = html.replace(/<font\b[^>]*>([\s\S]*?)<\/font>/gi, '<span style="font-size: 32px">$1</span>');

  // Transform inline font-size px to responsive max(px, em) scaling so size 32 is always larger than base title/heading text without clipping
  html = html.replace(/style="([^"]*font-size\s*:\s*(\d+)px[^"]*)"/gi, (match, fullStyle, sizePx) => {
    const num = Number.parseInt(sizePx, 10);
    if (!num) return match;
    let emScale = 1;
    if (num <= 12) emScale = 0.8;
    else if (num <= 16) emScale = 1;
    else if (num <= 20) emScale = 1.15;
    else if (num <= 24) emScale = 1.25;
    else if (num <= 28) emScale = 1.35;
    else emScale = 1.45;

    const responsiveStyle = fullStyle.replace(
      /font-size\s*:\s*\d+px/i,
      `font-size: max(${num}px, ${emScale}em); display: inline; line-height: inherit`,
    );
    return `style="${responsiveStyle}"`;
  });

  // Convert legacy bracket tags
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\{i\}([\s\S]*?)\{\/i\}/gi, "<em>$1</em>");
  html = html.replace(/\{u\}([\s\S]*?)\{\/u\}/gi, "<u>$1</u>");
  html = html.replace(/\{mark\}([\s\S]*?)\{\/mark\}/gi, "<mark>$1</mark>");

  // Strip any raw leftover {color:...}, {size:...}, or bracket tags
  html = html.replace(/\{color:[^}]+\}/gi, "");
  html = html.replace(/\{\/color\}/gi, "");
  html = html.replace(/\{size:[^}]+\}/gi, "");
  html = html.replace(/\{\/size\}/gi, "");
  html = html.replace(/\{[a-z/]+\}/gi, "");

  return html;
};

export function FormattedText({ text, className = "", style = {}, tag: Tag = "span", ignoreColor = false, ...props }) {
  if (!text) return null;
  const htmlContent = formatInlineTextToHtml(text, { ignoreColor });

  return (
    <Tag
      className={className}
      style={style}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
      {...props}
    />
  );
}
