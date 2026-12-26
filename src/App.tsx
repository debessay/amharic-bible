import { useCallback, useEffect, useMemo, useState } from "react";
import { bookById, type BookMeta } from "./model";
import { loadState, saveState, type Persisted, type Place } from "./storage";
import { Books } from "./views/Books";
import { Reader } from "./views/Reader";
import { SearchView } from "./views/Search";
import { Study } from "./views/Study";
import { AboutSheet, SettingsSheet } from "./views/Sheets";

export type Route =
  | { name: "read"; book: string; ch: number; v?: number }
  | { name: "books" }
  | { name: "chapters"; book: string }
  | { name: "search"; q: string }
  | { name: "study" };

type InstallPrompt = Event & { prompt: () => Promise<void> };

function parseRoute(hash: string): Route | null {
  const body = decodeURIComponent(hash.replace(/^#\/?/, ""));
  const p = body.split("/").filter(Boolean);
  if (!p.length) return null;
  if (p[0] === "books" && p[1] && bookById(p[1])) return { name: "chapters", book: p[1] };
  if (p[0] === "books") return { name: "books" };
  if (p[0] === "study") return { name: "study" };
  if (p[0] === "q") return { name: "search", q: p.slice(1).join("/") };
  if (p[0] === "r" && p[1] && p[2] && bookById(p[1])) {
    const ch = Number(p[2]);
    if (!Number.isFinite(ch) || ch < 1) return null;
    const v = p[3] ? Number(p[3]) : undefined;
    return { name: "read", book: p[1], ch, v: v && v > 0 ? v : undefined };
  }
  return null;
}

export function href(route: Route): string {
  if (route.name === "books") return "#/books";
  if (route.name === "chapters") return `#/books/${route.book}`;
  if (route.name === "study") return "#/study";
  if (route.name === "search") return route.q ? `#/q/${encodeURIComponent(route.q)}` : "#/q";
  return `#/r/${route.book}/${route.ch}${route.v ? `/${route.v}` : ""}`;
}

function openingRoute(last: Place | null): Route {
  if (last && bookById(last.book)) return { name: "read", book: last.book, ch: last.ch, v: last.v };
  return { name: "read", book: "gen", ch: 1 };
}

const THEME_COLOR: Record<Persisted["theme"], string> = {
  light: "#1c1712",
  sepia: "#4a3424",
  dark: "#12110e",
};

const ADIS_LDET_HREF = `${import.meta.env.BASE_URL}adis-ldet/`;

export default function App() {
  const [data, setData] = useState(loadState);
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash) ?? openingRoute(loadState().last));
  const [settings, setSettings] = useState(false);
  const [about, setAbout] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [install, setInstall] = useState<InstallPrompt | null>(null);

  const patch = useCallback((fn: (d: Persisted) => Persisted) => {
    setData(fn);
  }, []);

  useEffect(() => {
    saveState(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[data.theme]);
  }, [data.theme]);

  useEffect(() => {
    const onHash = () => {
      const next = parseRoute(location.hash);
      if (next) setRoute(next);
    };
    window.addEventListener("hashchange", onHash);
    if (!parseRoute(location.hash)) {
      const opening = openingRoute(loadState().last);
      history.replaceState(null, "", href(opening));
      setRoute(opening);
    }
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1700);
    return () => window.clearTimeout(t);
  }, [toast]);

  const go = useCallback((next: Route, mode: "push" | "replace" = "push") => {
    const h = href(next);
    if (mode === "replace") {
      history.replaceState(null, "", h);
      setRoute(next);
      return;
    }
    if (location.hash !== h) location.hash = h.slice(1);
    else setRoute(next);
  }, []);

  const ping = useCallback((message: string) => setToast(message), []);

  const nav = useMemo(() => {
    const read = route.name === "read" ? route : data.last ? { name: "read" as const, book: data.last.book, ch: data.last.ch, v: data.last.v } : { name: "read" as const, book: "gen", ch: 1 };
    return [
      { id: "read", href: href(read), label: "ንባብ", sub: "Read", on: route.name === "read" },
      { id: "books", href: "#/books", label: "መጻሕፍት", sub: "Books", on: route.name === "books" || route.name === "chapters" },
      { id: "search", href: "#/q", label: "ፈልግ", sub: "Search", on: route.name === "search" },
      { id: "study", href: "#/study", label: "የእኔ", sub: "Saved", on: route.name === "study" },
    ];
  }, [route, data.last]);

  const titleBook: BookMeta | undefined =
    route.name === "read" || route.name === "chapters" ? bookById(route.book) : undefined;

  return (
    <div className="app notranslate" translate="no" style={{ ["--fs" as string]: `${data.fontSize}px`, ["--lh" as string]: String(data.lineHeight) }}>
      <header className="top">
        <div className="top-row">
          {route.name === "chapters" ? (
            <button className="icon-btn" type="button" onClick={() => go({ name: "books" })} aria-label="All books">
              <Chevron />
            </button>
          ) : route.name === "read" ? (
            <a className="icon-btn" href="#/books" aria-label="Books">
              <GridIcon />
            </a>
          ) : (
            <span className="brand geez">መጽሐፍ</span>
          )}
          <div className="top-title" aria-label={route.name === "search" ? "ፈልግ · Search" : undefined}>
            {route.name === "read" && titleBook ? (
              <>
                <strong className="geez">{titleBook.am}</strong>
                <span>
                  {titleBook.en} {route.ch}
                </span>
              </>
            ) : route.name === "chapters" && titleBook ? (
              <>
                <strong className="geez">{titleBook.am}</strong>
                <span>{titleBook.en}</span>
              </>
            ) : route.name === "search" ? (
              <>
                <strong className="geez">ፈልግ</strong>
                <span>Search</span>
              </>
            ) : route.name === "study" ? (
              <>
                <strong className="geez">የእኔ</strong>
                <span>Saved on this device</span>
              </>
            ) : (
              <>
                <strong className="geez">መጽሐፍ ቅዱስ</strong>
                <span>Amharic Bible</span>
              </>
            )}
          </div>
          <a className="book-link" href={ADIS_LDET_HREF} aria-label="አዲስ ልደት · Book" title="አዲስ ልደት · Book">
            <span className="geez">አዲስ ልደት</span>
            <small>Book</small>
          </a>
          <button className="icon-btn aa" type="button" onClick={() => setSettings(true)} aria-label="Reading settings">
            Aa
          </button>
        </div>
      </header>

      <main className="stage">
        {route.name === "read" && <Reader route={route} data={data} patch={patch} go={go} ping={ping} />}
        {route.name === "books" && <Books data={data} go={go} onAbout={() => setAbout(true)} />}
        {route.name === "chapters" && titleBook && <ChapterGrid book={titleBook} go={go} />}
        {route.name === "search" && <SearchView initialQuery={route.q} data={data} patch={patch} go={go} ping={ping} />}
        {route.name === "study" && <Study data={data} patch={patch} go={go} onAbout={() => setAbout(true)} />}
      </main>

      <nav className="nav">
        {nav.map((item) => (
          <a
            key={item.id}
            href={item.href}
            className={item.on ? "on" : ""}
            aria-current={item.on ? "page" : undefined}
            aria-label={item.id === "search" ? "ፈልግ · Search" : undefined}
            title={item.id === "search" ? "ፈልግ · Search" : undefined}
          >
            <NavIcon id={item.id} />
            <span className="geez">{item.label}</span>
            <small>{item.sub}</small>
          </a>
        ))}
      </nav>

      {settings && (
        <SettingsSheet
          data={data}
          patch={patch}
          onClose={() => setSettings(false)}
          onAbout={() => {
            setSettings(false);
            setAbout(true);
          }}
        />
      )}
      {about && (
        <AboutSheet
          install={install}
          onInstall={async () => {
            await install?.prompt();
            setInstall(null);
          }}
          onClose={() => setAbout(false)}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function ChapterGrid({ book, go }: { book: BookMeta; go: (r: Route) => void }) {
  return (
    <div className="page">
      <p className="lede">
        {book.n.length} ምዕራፎች · {book.verses.toLocaleString()} verses
      </p>
      <div className="chapter-grid">
        {book.n.map((count, i) => (
          <button key={i + 1} type="button" onClick={() => go({ name: "read", book: book.id, ch: i + 1 })}>
            <b>{i + 1}</b>
            <small>{count}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function NavIcon({ id }: { id: string }) {
  if (id === "books") return <GridIcon />;
  if (id === "search")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M16 16.5 20 20.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  if (id === "study")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4.5h8.5a2 2 0 0 1 2 2V20l-5.2-2.6L7.2 20V6.5a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5.5h6.2A2.2 2.2 0 0 1 13.4 7.7V19a2 2 0 0 0-2.2-1.6H5V5.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M19 5.5h-6.2A2.2 2.2 0 0 0 10.6 7.7V19a2 2 0 0 1 2.2-1.6H19V5.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
