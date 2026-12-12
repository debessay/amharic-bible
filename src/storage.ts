export type ThemeName = "light" | "sepia" | "dark";
export type HighlightName = "amber" | "rose" | "leaf" | "sea" | "iris";

export type Place = {
  book: string;
  ch: number;
  v: number;
  at: number;
};

export type TrFlags = {
  am: boolean;
  sera: boolean;
  kjv: boolean;
  web: boolean;
};

export type Persisted = {
  theme: ThemeName;
  fontSize: number;
  lineHeight: number;
  strongs: boolean;
  redLetter: boolean;
  tr: TrFlags;
  seraCase: boolean;
  last: Place | null;
  history: Place[];
  bookmarks: Place[];
  highlights: Record<string, HighlightName>;
  notes: Record<string, { t: string; at: number }>;
};

const KEY = "metshaf.v1";

export const HIGHLIGHTS: { id: HighlightName; label: string }[] = [
  { id: "amber", label: "ወርቅ" },
  { id: "rose", label: "ቀይ" },
  { id: "leaf", label: "አረንጓዴ" },
  { id: "sea", label: "ሰማያዊ" },
  { id: "iris", label: "ሐምራዊ" },
];

function fresh(): Persisted {
  const dark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  return {
    theme: dark ? "dark" : "light",
    fontSize: 19,
    lineHeight: 1.72,
    strongs: false,
    redLetter: true,
    tr: { am: true, sera: false, kjv: false, web: false },
    seraCase: false,
    last: null,
    history: [],
    bookmarks: [],
    highlights: {},
    notes: {},
  };
}

export function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    const base = fresh();
    return {
      ...base,
      ...parsed,
      tr: { ...base.tr, ...parsed.tr },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      highlights: parsed.highlights && typeof parsed.highlights === "object" ? parsed.highlights : {},
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
    };
  } catch {
    return fresh();
  }
}

export function saveState(state: Persisted) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function placeKey(book: string, ch: number, v: number) {
  return `${book}.${ch}.${v}`;
}
