import { looksLikeHtml, markdownToHtml, sanitizeAiHtml } from "./aiHtmlContent";

const EXAM_TAG_ALLOW =
  "p|br|strong|b|em|i|u|sub|sup|ul|ol|li|table|thead|tbody|tfoot|tr|th|td|caption|colgroup|col|h[1-6]|blockquote|div|span|img|figure|figcaption";

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeBasicEntities(value) {
  return String(value || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function isNumericCell(cell) {
  const text = String(cell || "").trim();
  if (!text || text === "-" || /^[-–—]+$/.test(text)) return true;
  return /^[\(\[]?-?[\d,]+(?:\.\d+)?[\)\]]?%?$/.test(text.replace(/\s/g, ""));
}

/**
 * Convert literal [TABLE] ... [/TABLE] pipe blocks into real HTML tables.
 * Handles plain text and extractor HTML that left markers inside <p>/<br>.
 */
export function expandPseudoTables(input) {
  let value = String(input || "");
  if (!/\[TABLE\]/i.test(value)) return value;

  const opens = (value.match(/\[TABLE\]/gi) || []).length;
  const closes = (value.match(/\[\/TABLE\]/gi) || []).length;
  if (opens > closes) value = `${value}\n[/TABLE]`;

  value = value.replace(/<p([^>]*)>\s*(\[TABLE\][\s\S]*?\[\/TABLE\])\s*<\/p>/gi, "$2");

  return value.replace(/\[TABLE\]([\s\S]*?)\[\/TABLE\]/gi, (_match, body) => {
    const lines = decodeBasicEntities(body)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
      .replace(/<\/div>\s*<div[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .split(/\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^\[\/?TABLE\]$/i.test(line));

    if (!lines.length) return "";

    const rows = lines
      .map((line) =>
        line
          .split("|")
          .map((cell) => cell.trim())
          .filter(
            (cell, index, all) =>
              !(all.length > 2 && cell === "" && (index === 0 || index === all.length - 1))
          )
      )
      .filter((row) => row.length);

    if (!rows.length) return "";
    if (rows.length === 1 && rows[0].length === 1) {
      return `<p>${escapeHtml(rows[0][0])}</p>`;
    }

    const width = Math.max(...rows.map((row) => row.length));
    const normalized = rows.map((row) => {
      const next = [...row];
      while (next.length < width) next.push("");
      return next;
    });

    const firstNumeric = normalized[0].slice(1).filter(Boolean).every(isNumericCell);
    const headerCount = firstNumeric ? 0 : 1;
    const head = normalized.slice(0, headerCount);
    const bodyRows = normalized.slice(headerCount);

    const rowHtml = (cells, header) => {
      const tag = header ? "th" : "td";
      return `<tr>${cells
        .map((cell, index) => {
          const align = index > 0 && isNumericCell(cell) ? ' align="right"' : "";
          return `<${tag}${align}>${escapeHtml(cell)}</${tag}>`;
        })
        .join("")}</tr>`;
    };

    return `<div class="pq-table-wrap"><table class="pq-exam-table">${
      head.length ? `<thead>${head.map((row) => rowHtml(row, true)).join("")}</thead>` : ""
    }<tbody>${bodyRows.map((row) => rowHtml(row, false)).join("")}</tbody></table></div>`;
  });
}

/** Prefer stored HTML from paper extraction; otherwise normalize plain/markdown text. */
export function resolvePastQuestionHtml(text, html) {
  const rawHtml = String(html || "").trim();
  if (rawHtml) {
    return sanitizeExamHtml(rawHtml);
  }
  const value = String(text || "").trim();
  if (!value) return "";
  if (/\[TABLE\]/i.test(value)) {
    return sanitizeExamHtml(expandPseudoTables(value));
  }
  if (looksLikeHtml(value)) {
    return sanitizeExamHtml(value);
  }
  return sanitizeExamHtml(markdownToHtml(value));
}

export function sanitizeExamHtml(html) {
  let cleaned = sanitizeAiHtml(expandPseudoTables(html));
  cleaned = cleaned.replace(
    new RegExp(`<(?!\\/?(?:${EXAM_TAG_ALLOW})\\b)[^>]+>`, "gi"),
    ""
  );
  return cleaned;
}

export function hasPastQuestionContent(text, html) {
  return Boolean(String(html || "").trim() || String(text || "").trim());
}
