import type { ReactNode } from "react";
import { bookById } from "../model";
import { placeKey, type Persisted, type Place } from "../storage";
import type { Route } from "../App";

export function Study({
  data,
  patch,
  go,
  onAbout,
}: {
  data: Persisted;
  patch: (fn: (d: Persisted) => Persisted) => void;
  go: (r: Route) => void;
  onAbout: () => void;
}) {
  const notes = Object.entries(data.notes).filter(([, note]) => note.t.trim());
  return (
    <div className="page">
      <Section title="እልባት" sub="Bookmarks" empty="እልባት የለም። ቁጥርን ነክተህ ያስቀምጣለህ።">
        {data.bookmarks.map((place) => (
          <Row
            key={placeKey(place.book, place.ch, place.v) + place.at}
            place={place}
            onOpen={() => go({ name: "read", book: place.book, ch: place.ch, v: place.v })}
            onRemove={() => patch((d) => ({ ...d, bookmarks: d.bookmarks.filter((b) => !same(b, place)) }))}
          />
        ))}
      </Section>
      <Section title="ማስታወሻ" sub="Notes" empty="የግል ማስታወሻ የለም።">
        {notes.map(([key, note]) => {
          const place = fromKey(key);
          if (!place) return null;
          return (
            <Row
              key={key}
              place={{ ...place, at: note.at }}
              detail={note.t}
              onOpen={() => go({ name: "read", book: place.book, ch: place.ch, v: place.v })}
              onRemove={() =>
                patch((d) => {
                  const notes = { ...d.notes };
                  delete notes[key];
                  return { ...d, notes };
                })
              }
            />
          );
        })}
      </Section>
      <Section title="ቀለም" sub="Highlights" empty="ምልክት የተደረገ ቁጥር የለም።">
        {Object.entries(data.highlights).map(([key, color]) => {
          const place = fromKey(key);
          if (!place) return null;
          return (
            <Row
              key={key}
              place={{ ...place, at: 0 }}
              swatch={color}
              onOpen={() => go({ name: "read", book: place.book, ch: place.ch, v: place.v })}
              onRemove={() =>
                patch((d) => {
                  const highlights = { ...d.highlights };
                  delete highlights[key];
                  return { ...d, highlights };
                })
              }
            />
          );
        })}
      </Section>
      <Section title="ታሪክ" sub="Recent chapters" empty="ንባብ ሲጀምር እዚህ ይታያል።">
        {data.history.map((place) => (
          <Row key={place.book + place.ch + place.at} place={place} onOpen={() => go({ name: "read", book: place.book, ch: place.ch, v: place.v })} />
        ))}
      </Section>
      <button className="text-btn" type="button" onClick={onAbout}>
        ስለ መጽሐፉ · About
      </button>
    </div>
  );
}

function Section({ title, sub, empty, children }: { title: string; sub: string; empty: string; children: ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <section className="study-sec">
      <header>
        <h2 className="geez">{title}</h2>
        <span>{sub}</span>
      </header>
      {items.length === 0 ? <p className="empty">{empty}</p> : <ul>{items}</ul>}
    </section>
  );
}

function Row({
  place,
  detail,
  swatch,
  onOpen,
  onRemove,
}: {
  place: Place;
  detail?: string;
  swatch?: string;
  onOpen: () => void;
  onRemove?: () => void;
}) {
  const book = bookById(place.book);
  return (
    <li className="study-row">
      <button type="button" onClick={onOpen}>
        {swatch && <i className={`swatch hl-${swatch}`} />}
        <strong className="geez">
          {book?.am ?? place.book} {place.ch}:{place.v}
        </strong>
        <small>
          {book?.en} {place.ch}:{place.v}
        </small>
        {detail && <p translate="no">{detail}</p>}
      </button>
      {onRemove && (
        <button type="button" className="ghost" onClick={onRemove} aria-label="Remove">
          ×
        </button>
      )}
    </li>
  );
}

function same(a: Place, b: Place) {
  return a.book === b.book && a.ch === b.ch && a.v === b.v;
}

function fromKey(key: string): { book: string; ch: number; v: number } | null {
  const [book, ch, v] = key.split(".");
  const chapter = Number(ch);
  const verse = Number(v);
  if (!book || !chapter || !verse) return null;
  return { book, ch: chapter, v: verse };
}
