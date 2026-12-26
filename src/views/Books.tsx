import { useMemo, useState } from "react";
import { bookById, catalog, type BookMeta } from "../model";
import type { Persisted } from "../storage";
import type { Route } from "../App";

export function Books({ data, go, onAbout }: { data: Persisted; go: (r: Route) => void; onAbout: () => void }) {
  const [q, setQ] = useState("");
  const [side, setSide] = useState<"all" | "ot" | "nt">("all");
  const query = q.trim().toLowerCase();
  const books = useMemo(
    () =>
      catalog.books.filter((b) => {
        if (side !== "all" && b.t !== side) return false;
        if (!query) return true;
        return b.en.toLowerCase().includes(query) || b.am.includes(q.trim()) || b.short.toLowerCase().includes(query) || b.abbr.includes(q.trim());
      }),
    [query, q, side],
  );
  const last = data.last ? bookById(data.last.book) : undefined;

  return (
    <div className="page">
      <a className="continue extra-book" href={`${import.meta.env.BASE_URL}adis-ldet/`}>
        <span>መጽሐፍ · Book</span>
        <strong className="geez">አዲስ ልደት</strong>
        <small>Adis Ldet · Bishop Teklemariam Gezahegn</small>
      </a>
      {last && data.last && (
        <button className="continue" type="button" onClick={() => go({ name: "read", book: last.id, ch: data.last!.ch, v: data.last!.v })}>
          <span>ከቆምክበት</span>
          <strong className="geez">
            {last.am} {data.last.ch}:{data.last.v}
          </strong>
          <small>
            {last.en} {data.last.ch}:{data.last.v}
          </small>
        </button>
      )}
      <div className="seg">
        {(
          [
            ["all", "ሁሉ"],
            ["ot", "ብሉይ"],
            ["nt", "አዲስ"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={side === id ? "on" : ""} onClick={() => setSide(id)}>
            {label}
          </button>
        ))}
      </div>
      <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="የመጽሐፍ ስም · book name" aria-label="Filter books" />
      <section className="book-list">
        {books.map((book) => (
          <BookRow key={book.id} book={book} onOpen={() => go({ name: "chapters", book: book.id })} />
        ))}
        {books.length === 0 && <p className="empty">ምንም አልተገኘም</p>}
      </section>
      <button className="text-btn" type="button" onClick={onAbout}>
        ስለ መጽሐፉ · About
      </button>
    </div>
  );
}

function BookRow({ book, onOpen }: { book: BookMeta; onOpen: () => void }) {
  return (
    <button className="book-row" type="button" onClick={onOpen}>
      <span>
        <strong className="geez">{book.am}</strong>
        <small>{book.en}</small>
      </span>
      <em>{book.n.length}</em>
    </button>
  );
}
