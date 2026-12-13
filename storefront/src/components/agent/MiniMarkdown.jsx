import { Link } from "react-router-dom";
import { useTheme } from "../../theme/ThemeContext";

/**
 * Tiny, dependency-free markdown renderer for the assistant's text replies.
 * Output is built from React elements only (no dangerouslySetInnerHTML).
 *
 * Handles: paragraphs, #headings, - / 1. lists, **bold**, `code`, [links](url),
 * ![images](url) and bare image URLs.
 *
 * Pipe tables are NOT rendered as tables — each row becomes a small card
 * (thumbnail + title + "label: value" lines), which reads much better in a
 * narrow chat panel.
 */

const IMAGE_URL = /^https?:\/\/[^\s)]+\.(?:png|jpe?g|webp|gif|avif)(?:\?[^\s)]*)?$/i;
const MD_IMAGE = /^!\[[^\]]*\]\(([^)\s]+)\)$/;
const INLINE_SPLIT =
  /(!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+\.(?:png|jpe?g|webp|gif|avif)(?:\?[^\s)]*)?)/gi;

const isSafeUrl = (u) => /^https?:\/\//i.test(u) || u.startsWith("/");

function ChatImage({ src, alt }) {
  const { t } = useTheme();
  if (!isSafeUrl(src)) return null;
  return (
    <img
      src={src}
      alt={alt || ""}
      loading="lazy"
      className={`my-1 block max-h-44 max-w-full border ${t.border} object-cover`}
    />
  );
}

function renderInline(text, keyBase, t) {
  return text.split(INLINE_SPLIT).map((tok, i) => {
    const key = `${keyBase}-${i}`;
    if (!tok) return null;

    let m = tok.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (m) return <ChatImage key={key} src={m[2]} alt={m[1]} />;

    m = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (m) {
      const [, label, url] = m;
      if (!isSafeUrl(url)) return label;
      const cls = "font-semibold text-orange-500 underline underline-offset-2 hover:text-orange-400";
      return url.startsWith("/") ? (
        <Link key={key} to={url} className={cls}>
          {label}
        </Link>
      ) : (
        <a key={key} href={url} target="_blank" rel="noopener noreferrer" className={cls}>
          {label}
        </a>
      );
    }

    m = tok.match(/^\*\*([^*]+)\*\*$/);
    if (m) return <strong key={key} className="font-bold">{m[1]}</strong>;

    m = tok.match(/^`([^`]+)`$/);
    if (m)
      return (
        <code key={key} className="bg-orange-500/10 px-1 font-mono text-[0.85em]">
          {m[1]}
        </code>
      );

    if (IMAGE_URL.test(tok)) return <ChatImage key={key} src={tok} />;
    return tok;
  });
}

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

const isTableSeparator = (line) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line.trim());
const isListLine = (line) => /^\s*([-*•]|\d+[.)])\s+/.test(line);

/** Returns an image URL if the cell is (only) an image, otherwise null. */
function cellImage(cell) {
  const md = cell.match(MD_IMAGE);
  if (md) return md[1];
  return IMAGE_URL.test(cell) ? cell : null;
}

function parseBlocks(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    // table -> row cards
    if (line.trim().startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push({ type: "heading", text: heading[1] });
      i++;
      continue;
    }

    if (isListLine(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      while (i < lines.length && isListLine(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, ""));
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !isListLine(lines[i]) &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !lines[i].trim().startsWith("|")
    ) {
      para.push(lines[i]);
      i++;
    }
    if (para.length === 0) {
      para.push(lines[i]);
      i++;
    }
    blocks.push({ type: "paragraph", text: para.join("\n") });
  }
  return blocks;
}

function TableRowCards({ headers, rows, t, keyBase }) {
  return (
    <div className="my-2 space-y-2">
      {rows.map((row, ri) => {
        const imgIdx = row.findIndex((c) => cellImage(c));
        const img = imgIdx >= 0 ? cellImage(row[imgIdx]) : null;
        const rest = row.map((c, ci) => ({ c, ci })).filter(({ c, ci }) => ci !== imgIdx && c && c !== "-");
        const [title, ...details] = rest;
        return (
          <div key={`${keyBase}-r${ri}`} className={`flex gap-3 border ${t.border} ${t.surface} p-2.5`}>
            {img && isSafeUrl(img) && (
              <img src={img} alt="" loading="lazy" className={`h-16 w-16 shrink-0 border ${t.border} object-cover`} />
            )}
            <div className="min-w-0 flex-1">
              {title && (
                <p className={`text-sm font-bold ${t.text}`}>{renderInline(title.c, `${keyBase}-r${ri}-t`, t)}</p>
              )}
              {details.map(({ c, ci }) => (
                <p key={ci} className={`text-xs ${t.muted}`}>
                  {headers[ci] && <span className={`font-mono ${t.faint}`}>{headers[ci]}: </span>}
                  {renderInline(c, `${keyBase}-r${ri}-${ci}`, t)}
                </p>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function MiniMarkdown({ text }) {
  const { t } = useTheme();
  if (!text) return null;
  const blocks = parseBlocks(text);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((b, bi) => {
        const key = `b${bi}`;
        if (b.type === "heading")
          return (
            <p key={key} className="font-bold">
              {renderInline(b.text, key, t)}
            </p>
          );
        if (b.type === "list") {
          const Tag = b.ordered ? "ol" : "ul";
          return (
            <Tag key={key} className={`space-y-1 pl-5 ${b.ordered ? "list-decimal" : "list-disc"} marker:text-orange-500`}>
              {b.items.map((it, ii) => (
                <li key={ii}>{renderInline(it, `${key}-${ii}`, t)}</li>
              ))}
            </Tag>
          );
        }
        if (b.type === "table") return <TableRowCards key={key} {...b} t={t} keyBase={key} />;
        return (
          <p key={key} className="whitespace-pre-line">
            {renderInline(b.text, key, t)}
          </p>
        );
      })}
    </div>
  );
}
