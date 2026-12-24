import { useEffect, useMemo, useRef, useState } from "react";
import {
  TR_LABEL,
  TR_ORDER,
  bookById,
  groupRows,
  loadBook,
  mergedText,
  neighbor,
  shownRangeLabel,
  type Block,
  type BookFile,
  type TrKey,
} from "../model";
import { placeKey, type Persisted, type Place } from "../storage";
import { Marked, SeraText } from "../rich";
import { VerseSheet } from "./Sheets";
import type { Route } from "../App";

export function Reader({
  route,
  data,
  patch,
  go,
  ping,
}: {
  route: Extract<Route, { name: "read" }>;
  data: Persisted;
  patch: (fn: (d: Persisted) => Persisted) => void;
  go: (r: Route, mode?: "push" | "replace") => void;
  ping: (m: string) => void;
}) {
  const book = bookById(route.book);
  const [file, setFile] = useState<BookFile | null>(null);
  const [error, setError] = useState(false);
  const [jump, setJump] = useState("");
  const [open, setOpen] = useState<Block | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const seenTimer = useRef(0);

  const chapter = book ? Math.min(Math.max(1, route.ch), book.n.length) : 1;
  const active = TR_ORDER.filter((k) => data.tr[k]);

  useEffect(() => {
    if (!book) return;
    let cancel = false;
    setError(false);
    setFile(null);
    loadBook(book.id)
      .then((next) => {
        if (!cancel) setFile(next);
      })
      .catch(() => {
        if (!cancel) setError(true);
      });
    return () => {
      cancel = true;
    };
  }, [book]);

  useEffect(() => {
    setOpen(null);
    if (!book) return;
    patch((d) => {
      const max = book.n[chapter - 1] ?? 1;
      const same = d.last?.book === book.id && d.last.ch === chapter;
      const requested = route.v && route.v <= max ? route.v : 0;
      const v = requested || (same ? Math.min(d.last?.v ?? 1, max) : 1);
      const history = [{ book: book.id, ch: chapter, v, at: Date.now() }, ...d.history.filter((h) => h.book !== book.id || h.ch !== chapter)].slice(0, 40);
      const last: Place = { book: book.id, ch: chapter, v, at: Date.now() };
      return { ...d, history, last };
    });
  }, [book, chapter, route.v, patch]);

  const rows = file?.chapters[chapter - 1] ?? null;
  const blocks = useMemo(() => (rows ? groupRows(rows, false) : []), [rows]);

  useEffect(() => {
    const root = scroller.current;
    if (!root || !rows) return;
    if (route.v) {
      root.querySelector(`#v-${route.v}`)?.scrollIntoView({ block: "start" });
      return;
    }
    root.scrollTo({ top: 0 });
  }, [book?.id, chapter, route.v, rows]);

  useEffect(() => {
    const root = scroller.current;
    if (!root || !rows || !book) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        const v = Number((visible?.target as HTMLElement | undefined)?.dataset.v || 0);
        if (!v || !book) return;
        window.clearTimeout(seenTimer.current);
        seenTimer.current = window.setTimeout(() => {
          patch((d) => ({ ...d, last: { book: book.id, ch: chapter, v, at: Date.now() } }));
        }, 350);
      },
      { root, rootMargin: "0px 0px -68% 0px", threshold: 0.2 },
    );
    root.querySelectorAll<HTMLElement>("[data-v]").forEach((el) => obs.observe(el));
    return () => {
      obs.disconnect();
      window.clearTimeout(seenTimer.current);
    };
  }, [rows, book, chapter, patch]);

  useEffect(() => {
    const el = document.getElementById(`ch-${chapter}`);
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [book?.id, chapter]);

  if (!book) return null;

  const prev = neighbor(book.id, chapter, -1);
  const next = neighbor(book.id, chapter, 1);
  const goChap = (target: { book: string; ch: number } | null) => {
    if (!target) return;
    go({ name: "read", book: target.book, ch: target.ch });
  };

  return (
    <div className="reader">
      <div className="reader-tools">
        <button className="arrow" type="button" disabled={!prev} onClick={() => goChap(prev)} aria-label="Previous chapter">
          ‹
        </button>
        <div className="chaps" aria-label="Chapters">
          {book.n.map((_, i) => (
            <button
              key={i + 1}
              id={`ch-${i + 1}`}
              type="button"
              className={i + 1 === chapter ? "on" : ""}
              onClick={() => go({ name: "read", book: book.id, ch: i + 1 })}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <button className="arrow" type="button" disabled={!next} onClick={() => goChap(next)} aria-label="Next chapter">
          ›
        </button>
      </div>
      <div className="tool-row">
        <div className="chips" role="group" aria-label="Translations">
          {TR_ORDER.map((key) => (
            <button key={key} type="button" className={data.tr[key] ? "on" : ""} onClick={() => toggleTr(patch, key)}>
              {TR_LABEL[key]}
            </button>
          ))}
        </div>
        <form
          className="jump"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(jump);
            const max = book.n[chapter - 1] ?? 1;
            if (n >= 1 && n <= max) go({ name: "read", book: book.id, ch: chapter, v: n });
            setJump("");
          }}
        >
          <input inputMode="numeric" value={jump} onChange={(e) => setJump(e.target.value)} placeholder="#" aria-label="Go to verse" />
        </form>
      </div>
      <div
        className="scroller"
        ref={scroller}
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touch.current.x;
          const dy = t.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
          goChap(dx < 0 ? next : prev);
        }}
      >
        {error && (
          <p className="empty">
            መጽሐፉ አልተከፈተም። <button type="button" onClick={() => loadBook(book.id).then(setFile).catch(() => setError(true))}>እንደገና</button>
          </p>
        )}
        {!rows && !error && <p className="empty">እየተከፈተ ነው…</p>}
        {rows &&
          blocks.map((block) => (
            <VerseBlock
              key={block.start}
              bookId={book.id}
              chapter={chapter}
              block={block}
              active={active}
              data={data}
              single={active.length === 1}
              onOpen={() => setOpen(block)}
            />
          ))}
        {rows && (
          <div className="chapter-end">
            <button type="button" disabled={!prev} onClick={() => goChap(prev)}>
              ቀዳሚ
            </button>
            <button type="button" disabled={!next} onClick={() => goChap(next)}>
              ቀጣይ ምዕራፍ
            </button>
          </div>
        )}
      </div>
      {open && (
        <VerseSheet
          book={book}
          chapter={chapter}
          block={open}
          data={data}
          patch={patch}
          ping={ping}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function toggleTr(patch: (fn: (d: Persisted) => Persisted) => void, key: TrKey) {
  patch((d) => {
    const tr = { ...d.tr, [key]: !d.tr[key] };
    if (!TR_ORDER.some((k) => tr[k])) return d;
    return { ...d, tr };
  });
}

function VerseBlock({
  bookId,
  chapter,
  block,
  active,
  data,
  single,
  onOpen,
}: {
  bookId: string;
  chapter: number;
  block: Block;
  active: TrKey[];
  data: Persisted;
  single: boolean;
  onOpen: () => void;
}) {
  const hl = highlightFor(bookId, chapter, block, data);
  const marked = data.bookmarks.some((b) => b.book === bookId && b.ch === chapter && b.v >= block.start && b.v <= block.end);
  const noted = Array.from({ length: block.end - block.start + 1 }, (_, n) => data.notes[placeKey(bookId, chapter, block.start + n)]).some(Boolean);
  const range = shownRangeLabel(block.rows[0][4], active);
  const label = range ?? (block.start === block.end ? String(block.start) : `${block.start}-${block.end}`);
  return (
    <article
      id={`v-${block.start}`}
      data-v={block.start}
      className={`verse${hl ? ` hl-${hl}` : ""}${marked ? " marked" : ""}`}
      translate="no"
      onClick={() => {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) return;
        onOpen();
      }}
    >
      <button className="vnum" type="button" aria-label={`Verse ${label}`}>
        {label}
        {noted ? <i /> : null}
      </button>
      <div className={single ? "vbody single" : "vbody"}>
        {active.map((tr) => (
          <Translation key={tr} tr={tr} block={block} data={data} showLabel={!single} range={range} />
        ))}
      </div>
    </article>
  );
}

function highlightFor(bookId: string, chapter: number, block: Block, data: Persisted) {
  for (let v = block.start; v <= block.end; v++) {
    const color = data.highlights[placeKey(bookId, chapter, v)];
    if (color) return color;
  }
  return undefined;
}

function Translation({
  tr,
  block,
  data,
  showLabel,
  range,
}: {
  tr: TrKey;
  block: Block;
  data: Persisted;
  showLabel: boolean;
  range: string | null;
}) {
  if (tr === "am" || tr === "sera") {
    const idx = tr === "am" ? 0 : 1;
    const text = mergedText(block.rows, idx);
    return (
      <div className={`tr ${tr}`} lang={tr === "am" ? "am" : "am-Latn"} translate="no">
        {showLabel && <span className="kicker">{TR_LABEL[tr]}</span>}
        <p className={tr === "am" ? "geez" : "sera"}>{text ? tr === "am" ? text : <SeraText text={text} /> : <span className="gap-note">—</span>}</p>
      </div>
    );
  }
  return (
    <div className="tr en" lang="en" translate="no">
      {showLabel && <span className="kicker">{TR_LABEL[tr]}</span>}
      <div className={block.rows.some((row) => row[4]?.poem) && tr === "web" ? "poem" : undefined}>
        {block.rows.map((row, i) => {
          const encoded = tr === "kjv" ? row[2] : row[3];
          const para = i > 0 && ((tr === "kjv" && block.rows[i - 1][4]?.kp) || (tr === "web" && block.rows[i - 1][4]?.wp));
          return (
            <p key={i} className={para ? "para" : undefined}>
              {(range || block.rows.length > 1) && <sup className="mini">{block.start + i}</sup>}
              {encoded ? <Marked text={encoded} strongs={data.strongs && tr === "kjv"} redLetter={data.redLetter} /> : <span className="gap-note">—</span>}
              {tr === "kjv" && row[4]?.fn?.length ? (
                <details className="fn">
                  <summary>ማስታወሻ · Note</summary>
                  {row[4].fn.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </details>
              ) : null}
            </p>
          );
        })}
      </div>
    </div>
  );
}

