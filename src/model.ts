import catalogJson from "./generated/catalog.json";

export type Testament = "ot" | "nt";
export type TrKey = "am" | "sera" | "kjv" | "web";

export type BookMeta = {
  id: string;
  en: string;
  am: string;
  short: string;
  abbr: string;
  t: Testament;
  n: number[];
  verses: number;
};

export type Catalog = {
  books: BookMeta[];
  /** book id → chapter → verse → range label such as "14-15" */
  ranges?: Record<string, Record<string, Record<string, string>>>;
  totals: { books: number; chapters: number; verses: number };
};

export type Extra = {
  rg?: [number, number];
  kp?: 1;
  wp?: 1;
  poem?: 1;
  fn?: string[];
};

export type VerseRow = [string, string, string, string, Extra?];

export type BookFile = {
  id: string;
  chapters: VerseRow[][];
};

export const catalog = catalogJson as Catalog;

export const TR_ORDER: TrKey[] = ["am", "sera", "kjv", "web"];

export const TR_LABEL: Record<TrKey, string> = {
  am: "አማርኛ",
  sera: "SERA",
  kjv: "KJV",
  web: "WEB",
};

const bookCache = new Map<string, Promise<BookFile>>();

export function bookById(id: string): BookMeta | undefined {
  return catalog.books.find((b) => b.id === id);
}

export function bookIndex(id: string): number {
  return catalog.books.findIndex((b) => b.id === id);
}

export function neighbor(bookId: string, chapter: number, dir: -1 | 1): { book: string; ch: number } | null {
  const books = catalog.books;
  const i = bookIndex(bookId);
  if (i < 0) return null;
  const book = books[i];
  const next = chapter + dir;
  if (next >= 1 && next <= book.n.length) return { book: bookId, ch: next };
  const j = i + dir;
  if (j < 0 || j >= books.length) return null;
  const other = books[j];
  return { book: other.id, ch: dir < 0 ? other.n.length : 1 };
}

export function globalIndex(bookId: string, chapter: number, verse: number): number {
  let cursor = 0;
  for (const book of catalog.books) {
    if (book.id === bookId) {
      for (let c = 0; c < chapter - 1; c++) cursor += book.n[c] ?? 0;
      return cursor + verse - 1;
    }
    cursor += book.verses;
  }
  return -1;
}

export function locate(index: number): { book: BookMeta; ch: number; vs: number } | null {
  let cursor = 0;
  for (const book of catalog.books) {
    if (index < cursor + book.verses) {
      let local = index - cursor;
      for (let c = 0; c < book.n.length; c++) {
        if (local < book.n[c]) return { book, ch: c + 1, vs: local + 1 };
        local -= book.n[c];
      }
    }
    cursor += book.verses;
  }
  return null;
}

export function loadBook(id: string): Promise<BookFile> {
  const hit = bookCache.get(id);
  if (hit) return hit;
  const pending = fetch(`${import.meta.env.BASE_URL}bible/b/${id}.json`).then((res) => {
    if (!res.ok) throw new Error("missing");
    return res.json() as Promise<BookFile>;
  });
  bookCache.set(id, pending);
  pending.catch(() => bookCache.delete(id));
  return pending;
}

export function refKey(book: string, ch: number, v: number): string {
  return `${book}.${ch}.${v}`;
}

export type Block = { start: number; end: number; rows: VerseRow[] };

export function groupRows(rows: VerseRow[], merge: boolean): Block[] {
  const blocks: Block[] = [];
  for (let i = 0; i < rows.length; i++) {
    const rg = rows[i][4]?.rg;
    if (merge && rg && i === rg[0] - 1) {
      const grouped: VerseRow[] = [];
      let j = i;
      while (j < rows.length) {
        const next = rows[j][4]?.rg;
        if (!next || next[0] !== rg[0] || next[1] !== rg[1]) break;
        grouped.push(rows[j]);
        j++;
      }
      if (grouped.length > 1) {
        blocks.push({ start: i + 1, end: j, rows: grouped });
        i = j - 1;
        continue;
      }
    }
    blocks.push({ start: i + 1, end: i + 1, rows: [rows[i]] });
  }
  return blocks;
}

export function mergedText(rows: VerseRow[], index: 0 | 1) {
  const parts: string[] = [];
  for (const row of rows) {
    const text = row[index];
    if (text && text.trim() && !parts.includes(text)) parts.push(text);
  }
  return parts.join("\n");
}

export function blockPlain(block: Block, tr: TrKey) {
  if (tr === "am" || tr === "sera") return plainMarked(mergedText(block.rows, tr === "am" ? 0 : 1));
  return block.rows
    .map((row, i) => {
      const text = plainMarked(tr === "kjv" ? row[2] : row[3]);
      if (!text) return "";
      return block.rows.length > 1 ? `${block.start + i} ${text}` : text;
    })
    .filter(Boolean)
    .join("\n");
}

export function rangeLabelOf(extra?: Extra): string | null {
  const rg = extra?.rg;
  if (!rg || rg[1] <= rg[0]) return null;
  return `${rg[0]}-${rg[1]}`;
}

export function rangeAt(bookId: string, chapter: number, verse: number): string | null {
  return catalog.ranges?.[bookId]?.[String(chapter)]?.[String(verse)] ?? null;
}

/** Range label when an Amharic or SERA translation is on screen; English keeps its own number. */
export function shownRangeLabel(extra: Extra | undefined, active: TrKey[]): string | null {
  if (!active.some((t) => t === "am" || t === "sera")) return null;
  return rangeLabelOf(extra);
}

export function citationRef(chapter: number, verse: number, translations: TrKey[], extra?: Extra): string {
  const range = translations.some((t) => t === "am" || t === "sera") ? rangeLabelOf(extra) : null;
  return `${chapter}:${range ?? verse}`;
}

export function verseCopyText(
  book: BookMeta,
  chapter: number,
  verse: number,
  parts: { tr: TrKey; text: string }[],
  extra?: Extra,
): string {
  const ref = citationRef(
    chapter,
    verse,
    parts.map((p) => p.tr),
    extra,
  );
  const lines = [`${book.am} ${ref}`, `${book.en} ${ref}`];
  for (const part of parts) {
    const text = part.text.trim();
    if (!text) continue;
    lines.push("", TR_LABEL[part.tr], text);
  }
  lines.push("", "መጽሐፍ");
  return lines.join("\n").trim();
}

export function plainMarked(input: string): string {
  return input
    .replace(/[\uE000\uE001\uE002\uE003\uE008\uE009]/g, "")
    .replace(/\uE006[tsb]/g, "")
    .replace(/\uE007/g, "")
    .replace(/\{[HG]\d+\}/g, "")
    .replace(/[\uE004\uE005]/g, "\n")
    .replace(/«|»/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
