import { useEffect, useState } from "react";
import { TR_LABEL, TR_ORDER, catalog, citationRef, locate, rangeAt, verseCopyText, type TrKey } from "../model";
import { highlight, searchVerses, versePlain, type Hit } from "../search";
import type { Persisted } from "../storage";
import type { Route } from "../App";

export function SearchView({
  initialQuery,
  data,
  patch,
  go,
  ping,
}: {
  initialQuery: string;
  data: Persisted;
  patch: (fn: (d: Persisted) => Persisted) => void;
  go: (r: Route) => void;
  ping: (m: string) => void;
}) {
  const [q, setQ] = useState(initialQuery);
  const [tr, setTr] = useState<TrKey | "all">("all");
  const [side, setSide] = useState<"all" | "ot" | "nt">("all");
  const [bookId, setBookId] = useState("");
  const [shown, setShown] = useState(40);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ total: number; hits: Hit[] } | null>(null);
  const [snippets, setSnippets] = useState<Record<string, { tr: TrKey; before: string; match: string; after: string }[]>>({});

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const h = q.trim() ? `#/q/${encodeURIComponent(q.trim())}` : "#/q";
      if (location.hash !== h) history.replaceState(null, "", h);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [q]);

  useEffect(() => {
    const query = q.trim();
    if (foldLen(query) < 2) {
      setResult(null);
      setSnippets({});
      return;
    }
    let cancel = false;
    setBusy(true);
    const translations = tr === "all" ? TR_ORDER : [tr];
    searchVerses({ query, translations, testament: side, bookId, seraCase: data.seraCase })
      .then(async (found) => {
        if (cancel) return;
        setResult(found);
        const next: typeof snippets = {};
        for (const hit of found.hits.slice(0, shown)) {
          const parts = [];
          for (const key of hit.trs) {
            const raw = await versePlain(key, hit.index);
            const snip = highlight(raw, query, key, data.seraCase);
            if (snip) parts.push({ tr: key, ...snip });
          }
          next[hit.index] = parts;
        }
        if (!cancel) setSnippets(next);
      })
      .catch(() => {
        if (!cancel) setResult({ total: 0, hits: [] });
      })
      .finally(() => {
        if (!cancel) setBusy(false);
      });
    return () => {
      cancel = true;
    };
  }, [q, tr, side, bookId, data.seraCase, shown]);

  const geez = /[\u1200-\u137F]/.test(q);

  return (
    <div className="page search-page">
      <input
        className={`field query${geez ? " geez" : ""}`}
        value={q}
        onChange={(e) => {
          setShown(40);
          setQ(e.target.value);
        }}
        placeholder="ቃል · word"
        aria-label="ፈልግ · Search"
        autoCapitalize="off"
        autoCorrect="off"
      />
      <div className="chips">
        <button type="button" className={tr === "all" ? "on" : ""} onClick={() => setTr("all")}>
          ሁሉ
        </button>
        {TR_ORDER.map((key) => (
          <button key={key} type="button" className={tr === key ? "on" : ""} onClick={() => setTr(key)}>
            {TR_LABEL[key]}
          </button>
        ))}
      </div>
      <div className="chips">
        {(
          [
            ["all", "ሁሉም"],
            ["ot", "ብሉይ"],
            ["nt", "አዲስ"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={side === id ? "on" : ""} onClick={() => setSide(id)}>
            {label}
          </button>
        ))}
        <button
          type="button"
          className={data.seraCase ? "on" : ""}
          onClick={() => patch((d) => ({ ...d, seraCase: !d.seraCase }))}
          aria-pressed={data.seraCase}
        >
          SERA Aa
        </button>
      </div>
      <label className="book-filter">
        <span>መጽሐፍ</span>
        <select value={bookId} onChange={(e) => setBookId(e.target.value)} aria-label="Limit to a book">
          <option value="">ሁሉም መጻሕፍት</option>
          {catalog.books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.am} · {b.en}
            </option>
          ))}
        </select>
      </label>
      {!q.trim() && (
        <div className="hints">
          {["በመጀመሪያ", "feTere", "shepherd", "heavens"].map((sample) => (
            <button key={sample} type="button" onClick={() => setQ(sample)}>
              {sample}
            </button>
          ))}
        </div>
      )}
      {busy && <p className="empty">እየተፈለገ ነው…</p>}
      {result && (
        <p className="count">
          {result.total.toLocaleString()} {result.total === 1 ? "place" : "places"}
          {result.total > result.hits.length ? ` · showing ${result.hits.length}` : ""}
        </p>
      )}
      <ul className="hits">
        {(result?.hits ?? []).slice(0, shown).map((hit) => {
          const loc = locate(hit.index);
          if (!loc) return null;
          const label = rangeAt(loc.book.id, loc.ch, loc.vs);
          const ref = citationRef(loc.ch, loc.vs, hit.trs, label ? { rg: labelPair(label) } : undefined);
          return (
            <li key={hit.index} className="hit-row" translate="no">
              <button type="button" className="hit-open" onClick={() => go({ name: "read", book: loc.book.id, ch: loc.ch, v: loc.vs })}>
                <strong className="geez">
                  {loc.book.am} {ref}
                </strong>
                <small>
                  {loc.book.en} {ref}
                </small>
                {(snippets[hit.index] ?? []).map((snip) => (
                  <p
                    key={snip.tr}
                    className={snip.tr === "am" ? "geez" : snip.tr === "sera" ? "sera" : ""}
                    lang={snip.tr === "am" ? "am" : snip.tr === "sera" ? "am-Latn" : "en"}
                    translate="no"
                  >
                    <em>{TR_LABEL[snip.tr]}</em> {snip.before}
                    <mark>{snip.match}</mark>
                    {snip.after}
                  </p>
                ))}
              </button>
              <button
                type="button"
                className="hit-copy"
                aria-label="ቅዳ · Copy"
                title="ቅዳ · Copy"
                onClick={() => void copyHit(hit, ping)}
              >
                <span className="geez">ቅዳ</span>
                <small>Copy</small>
              </button>
            </li>
          );
        })}
      </ul>
      {result && shown < result.hits.length && (
        <button className="text-btn" type="button" onClick={() => setShown((n) => n + 40)}>
          ተጨማሪ
        </button>
      )}
    </div>
  );
}

function foldLen(q: string) {
  return q.replace(/\s+/g, "").length;
}

function labelPair(label: string): [number, number] | undefined {
  const dash = label.indexOf("-");
  if (dash < 1) return undefined;
  const start = Number(label.slice(0, dash));
  const end = Number(label.slice(dash + 1));
  if (!start || !end || end <= start) return undefined;
  return [start, end];
}

async function copyHit(hit: Hit, ping: (m: string) => void) {
  const loc = locate(hit.index);
  if (!loc) return;
  const label = rangeAt(loc.book.id, loc.ch, loc.vs);
  const parts = [];
  for (const tr of hit.trs) {
    parts.push({ tr, text: await versePlain(tr, hit.index) });
  }
  const text = verseCopyText(loc.book, loc.ch, loc.vs, parts, label ? { rg: labelPair(label) } : undefined);
  try {
    await navigator.clipboard.writeText(text);
    ping("ተቀድቷል · Copied");
  } catch {
    ping("መቅዳት አልተቻለም");
  }
}
