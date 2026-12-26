import { useEffect, useRef, useState, type ReactNode } from "react";
import { TR_ORDER, blockPlain, citationRef, verseCopyText, type Block, type BookMeta } from "../model";
import { HIGHLIGHTS, placeKey, type HighlightName, type Persisted } from "../storage";

export function SettingsSheet({
  data,
  patch,
  onClose,
  onAbout,
}: {
  data: Persisted;
  patch: (fn: (d: Persisted) => Persisted) => void;
  onClose: () => void;
  onAbout: () => void;
}) {
  return (
    <Scrim onClose={onClose}>
      <div className="sheet" role="dialog" aria-label="Reading settings">
        <div className="grab" />
        <h2>ንባብ</h2>
        <label className="slider">
          <span>የፊደል መጠን · {data.fontSize}</span>
          <input type="range" min={16} max={30} value={data.fontSize} onChange={(e) => patch((d) => ({ ...d, fontSize: Number(e.target.value) }))} />
        </label>
        <label className="slider">
          <span>የመስመር ክፍተት · {data.lineHeight.toFixed(2)}</span>
          <input
            type="range"
            min={145}
            max={220}
            value={Math.round(data.lineHeight * 100)}
            onChange={(e) => patch((d) => ({ ...d, lineHeight: Number(e.target.value) / 100 }))}
          />
        </label>
        <div className="theme-row">
          {(
            [
              ["light", "ብርሃን"],
              ["sepia", "ቡናማ"],
              ["dark", "ጨለማ"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={data.theme === id ? `theme ${id} on` : `theme ${id}`} onClick={() => patch((d) => ({ ...d, theme: id }))}>
              {label}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={data.strongs} onChange={(e) => patch((d) => ({ ...d, strongs: e.target.checked }))} />
          <span>KJV Strong’s numbers</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={data.redLetter} onChange={(e) => patch((d) => ({ ...d, redLetter: e.target.checked }))} />
          <span>Red-letter words of Jesus</span>
        </label>
        <p className="hint">ትርጉሞች ከንባቡ ላይ ይቀያየራሉ። አንዱ ቢያንስ ይቆያል።</p>
        <button className="text-btn" type="button" onClick={onAbout}>
          ስለ መጽሐፉ
        </button>
      </div>
    </Scrim>
  );
}

export function AboutSheet({ install, onInstall, onClose }: { install: { prompt: () => Promise<void> } | null; onInstall: () => void; onClose: () => void }) {
  return (
    <Scrim onClose={onClose}>
      <div className="sheet about" role="dialog" aria-label="About">
        <div className="grab" />
        <h2 className="geez">መጽሐፍ</h2>
        <p className="credit">Amharic Bible (1954 E.C.) • SERA edition by Aklilu Debessay • KJV • World English Bible (Public Domain) • Geez Gofa C font by Gofa Studio.</p>
        <p>
          <a href={`${import.meta.env.BASE_URL}adis-ldet/`}>አዲስ ልደት · Adis Ldet</a>
        </p>
        <p>
          አራቱም ትርጉሞች በመሣሪያው ላይ ይቀመጣሉ። ከበይነመረብ ውጭ ማንበብ፣ መፈለግ፣ እልባትና ማስታወሻ ይቻላል። ማስታወሻዎች ከዚህ መሣሪያ አይወጡም።
        </p>
        <p>The 1954 Amharic text, Basic SERA transliteration, King James Version, and World English Bible stay on this device after the app is installed. Bookmarks, highlights, and notes are stored only in this browser.</p>
        <p>
          Geez Gofa C is used under the SIL Open Font License.{" "}
          <a href="./fonts/OFL.txt">Font license</a>
        </p>
        {install ? (
          <button className="solid" type="button" onClick={onInstall}>
            ወደ መነሻ ጨምር · Install
          </button>
        ) : (
          <p className="hint">iPhone: Share, then Add to Home Screen. Android: install this app from the browser menu.</p>
        )}
      </div>
    </Scrim>
  );
}

export function VerseSheet({
  book,
  chapter,
  block,
  data,
  patch,
  ping,
  onClose,
}: {
  book: BookMeta;
  chapter: number;
  block: Block;
  data: Persisted;
  patch: (fn: (d: Persisted) => Persisted) => void;
  ping: (m: string) => void;
  onClose: () => void;
}) {
  const key = placeKey(book.id, chapter, block.start);
  const saved = data.notes[key]?.t ?? "";
  const [note, setNote] = useState(saved);
  const [writing, setWriting] = useState(Boolean(saved));
  const dirty = useRef(false);
  const bookmarked = data.bookmarks.some((b) => b.book === book.id && b.ch === chapter && b.v >= block.start && b.v <= block.end);
  const color = data.highlights[key];
  const label = citationRef(
    chapter,
    block.start,
    TR_ORDER.filter((tr) => data.tr[tr]),
    block.rows[0]?.[4],
  );

  useEffect(() => {
    if (!dirty.current) return;
    const t = window.setTimeout(() => {
      patch((d) => {
        const notes = { ...d.notes };
        if (note.trim()) notes[key] = { t: note, at: Date.now() };
        else delete notes[key];
        return { ...d, notes };
      });
    }, 280);
    return () => window.clearTimeout(t);
  }, [note, key, patch]);

  const shareText = () =>
    verseCopyText(
      book,
      chapter,
      block.start,
      TR_ORDER.filter((tr) => data.tr[tr]).map((tr) => ({ tr, text: blockPlain(block, tr) })),
      block.rows[0]?.[4],
    );

  const copy = async () => {
    const text = shareText();
    try {
      await navigator.clipboard.writeText(text);
      ping("ተቀድቷል · Copied");
    } catch {
      ping("መቅዳት አልተቻለም");
    }
  };

  const share = async () => {
    const text = shareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: `${book.en} ${label}`, text });
        return;
      } catch {
        return;
      }
    }
    await copy();
  };

  return (
    <Scrim onClose={onClose}>
      <div className="sheet" role="dialog" aria-label="Verse actions" translate="no">
        <div className="grab" />
        <p className="sheet-ref">
          <strong className="geez">
            {book.am} {label}
          </strong>
          <span>
            {book.en} {label}
          </span>
        </p>
        <div className="colors" role="group" aria-label="Highlight">
          {HIGHLIGHTS.map((swatch) => (
            <button
              key={swatch.id}
              type="button"
              className={`dot hl-${swatch.id}${color === swatch.id ? " on" : ""}`}
              aria-label={swatch.label}
              aria-pressed={color === swatch.id}
              onClick={() => setHighlight(patch, book.id, chapter, block, color === swatch.id ? null : swatch.id)}
            />
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            className={bookmarked ? "on" : ""}
            onClick={() => toggleBookmark(patch, book.id, chapter, block.start, bookmarked)}
            aria-label="እልባት · Bookmark"
            title="እልባት · Bookmark"
          >
            <span className="geez">እልባት</span>
            <small>Bookmark</small>
          </button>
          <button type="button" onClick={() => setWriting(true)} aria-label="ማስታወሻ · Note" title="ማስታወሻ · Note">
            <span className="geez">ማስታወሻ</span>
            <small>Note</small>
          </button>
          <button type="button" onClick={() => void copy()} aria-label="ቅዳ · Copy" title="ቅዳ · Copy">
            <span className="geez">ቅዳ</span>
            <small>Copy</small>
          </button>
          <button type="button" onClick={() => void share()} aria-label="አጋራ · Share" title="አጋራ · Share">
            <span className="geez">አጋራ</span>
            <small>Share</small>
          </button>
        </div>
        {writing && (
          <textarea
            className={/[\u1200-\u137F]/.test(note) ? "geez" : ""}
            value={note}
            onChange={(e) => {
              dirty.current = true;
              setNote(e.target.value);
            }}
            rows={4}
            placeholder="የግል ማስታወሻ · Note"
            aria-label="ማስታወሻ · Note"
          />
        )}
      </div>
    </Scrim>
  );
}

function setHighlight(
  patch: (fn: (d: Persisted) => Persisted) => void,
  book: string,
  chapter: number,
  block: Block,
  color: HighlightName | null,
) {
  patch((d) => {
    const highlights = { ...d.highlights };
    for (let v = block.start; v <= block.end; v++) {
      const key = placeKey(book, chapter, v);
      if (color) highlights[key] = color;
      else delete highlights[key];
    }
    return { ...d, highlights };
  });
}

function toggleBookmark(patch: (fn: (d: Persisted) => Persisted) => void, book: string, chapter: number, verse: number, on: boolean) {
  patch((d) => ({
    ...d,
    bookmarks: on
      ? d.bookmarks.filter((b) => !(b.book === book && b.ch === chapter && b.v === verse))
      : [{ book, ch: chapter, v: verse, at: Date.now() }, ...d.bookmarks],
  }));
}

function Scrim({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="scrim" onClick={onClose} role="presentation">
      <div onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}
