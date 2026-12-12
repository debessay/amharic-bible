import { globalIndex, locate, rangeAt, type TrKey } from "./model";

export type Snippet = { before: string; match: string; after: string };
export type Hit = { index: number; trs: TrKey[] };

type Folded = { text: string; map: number[] };

const rawCache = new Map<TrKey, string[]>();
const foldCache = new Map<string, string[]>();

const PUNCT = /[.,;:!?።፣፤፥፦፡፧፨“”‘’"'`()[\]{}<>/\\—–-]/;

function sensitive(tr: TrKey, seraCase: boolean) {
  return tr === "sera" && seraCase;
}

export function foldWithMap(raw: string, tr: TrKey, seraCase: boolean): Folded {
  const lower = !sensitive(tr, seraCase);
  const chars: string[] = [];
  const map: number[] = [];
  let pendingSpace = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "«" || ch === "»") continue;
    let piece = ch;
    if (ch === "\u2018" || ch === "\u2019") piece = "'";
    else if (ch === "\u201c" || ch === "\u201d") piece = '"';
    if (PUNCT.test(piece) || piece === "\n" || piece === "\t") {
      pendingSpace = chars.length > 0;
      continue;
    }
    if (piece.trim() === "") {
      pendingSpace = chars.length > 0;
      continue;
    }
    if (pendingSpace) {
      chars.push(" ");
      map.push(i);
      pendingSpace = false;
    }
    const out = lower ? piece.toLowerCase() : piece;
    for (const c of out) {
      chars.push(c);
      map.push(i);
    }
  }
  return { text: chars.join("").trim(), map };
}

export function fold(raw: string, tr: TrKey, seraCase: boolean) {
  return foldWithMap(raw, tr, seraCase).text;
}

export function highlight(raw: string, query: string, tr: TrKey, seraCase: boolean): Snippet | null {
  const q = fold(query, tr, seraCase);
  if (q.length < 2) return null;
  const { text, map } = foldWithMap(raw, tr, seraCase);
  const at = text.indexOf(q);
  if (at < 0 || !map.length) return null;
  const a = map[at];
  const b = (map[at + q.length - 1] ?? a) + 1;
  const beforeStart = Math.max(0, a - 42);
  return {
    before: (beforeStart > 0 ? "…" : "") + raw.slice(beforeStart, a),
    match: raw.slice(a, b),
    after: raw.slice(b, b + 72) + (b + 72 < raw.length ? "…" : ""),
  };
}

async function rawIndex(tr: TrKey): Promise<string[]> {
  const hit = rawCache.get(tr);
  if (hit) return hit;
  const res = await fetch(`${import.meta.env.BASE_URL}bible/s/${tr}.dat`);
  if (!res.ok) throw new Error("search index");
  const rows = (await res.text()).split("\u001e");
  rawCache.set(tr, rows);
  return rows;
}

async function foldedIndex(tr: TrKey, seraCase: boolean): Promise<string[]> {
  const key = `${tr}:${seraCase ? "1" : "0"}`;
  const hit = foldCache.get(key);
  if (hit) return hit;
  const raw = await rawIndex(tr);
  const folded = raw.map((row) => fold(row, tr, seraCase));
  foldCache.set(key, folded);
  return folded;
}

export async function searchVerses(opts: {
  query: string;
  translations: TrKey[];
  testament: "all" | "ot" | "nt";
  bookId: string;
  seraCase: boolean;
  limit?: number;
}): Promise<{ total: number; hits: Hit[] }> {
  const limit = opts.limit ?? 250;
  const hits: Hit[] = [];
  const byIndex = new Map<number, Hit>();
  let total = 0;
  for (const tr of opts.translations) {
    const q = fold(opts.query, tr, opts.seraCase);
    if (q.length < 2) continue;
    const folded = await foldedIndex(tr, opts.seraCase);
    for (let i = 0; i < folded.length; i++) {
      if (!folded[i].includes(q)) continue;
      const loc = locate(i);
      if (!loc) continue;
      if (opts.testament !== "all" && loc.book.t !== opts.testament) continue;
      if (opts.bookId && loc.book.id !== opts.bookId) continue;
      let index = i;
      if (tr === "am" || tr === "sera") {
        const label = rangeAt(loc.book.id, loc.ch, loc.vs);
        const dash = label?.indexOf("-") ?? -1;
        const start = dash > 0 ? Number(label!.slice(0, dash)) : 0;
        if (start > 0 && start !== loc.vs) {
          const canon = globalIndex(loc.book.id, loc.ch, start);
          if (canon >= 0) index = canon;
        }
      }
      let hit = byIndex.get(index);
      if (!hit) {
        total++;
        hit = { index, trs: [] };
        byIndex.set(index, hit);
        if (hits.length < limit) hits.push(hit);
      }
      if (!hit.trs.includes(tr)) hit.trs.push(tr);
    }
  }
  return { total, hits };
}

export async function versePlain(tr: TrKey, index: number): Promise<string> {
  const rows = await rawIndex(tr);
  return rows[index] ?? "";
}
