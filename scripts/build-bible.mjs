/**
 * Build-time parser for the four offline Bible texts.
 *
 * Amharic (1954) lines keep a book/chapter/verse prefix that is stripped here.
 * SERA, KJV, and WEB are aligned to those 31,102 verse slots.
 * Module footers are never written — verse lines only.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "sources");
const bibleDir = path.join(root, "public", "bible");
const bookDir = path.join(bibleDir, "b");
const searchDir = path.join(bibleDir, "s");
const generatedDir = path.join(root, "src", "generated");

const UPLOADS = {
  am: "/agent/uploads/AMHARIC_f620.ont",
  sera: "/agent/uploads/amh_b-SERA_050b.ont",
  kjv: "/agent/uploads/kjv_7318.ont",
  web: "/agent/uploads/WEB_90ba.ont",
};

const VERSE_COUNT = 31102;
const WEB_REV_22_21 = "The grace of the Lord Jesus Christ be with all the saints. Amen.";

const ON_I = "\uE000";
const OFF_I = "\uE001";
const ON_R = "\uE002";
const OFF_R = "\uE003";
const BR = "\uE004";
const PARA = "\uE005";
const H_ON = "\uE006";
const H_OFF = "\uE007";
const A_ON = "\uE008";
const A_OFF = "\uE009";

const BOOKS = [
  { id: "gen", en: "Genesis", am: "ዘፍጥረት", short: "Gen", t: "ot", chapters: 50 },
  { id: "exo", en: "Exodus", am: "ዘጸአት", short: "Exo", t: "ot", chapters: 40 },
  { id: "lev", en: "Leviticus", am: "ዘሌዋውያን", short: "Lev", t: "ot", chapters: 27 },
  { id: "num", en: "Numbers", am: "ዘኍልቍ", short: "Num", t: "ot", chapters: 36 },
  { id: "deu", en: "Deuteronomy", am: "ዘዳግም", short: "Deu", t: "ot", chapters: 34 },
  { id: "jos", en: "Joshua", am: "ኢያሱ", short: "Jos", t: "ot", chapters: 24 },
  { id: "jdg", en: "Judges", am: "መሳፍንት", short: "Jdg", t: "ot", chapters: 21 },
  { id: "rut", en: "Ruth", am: "ሩት", short: "Rut", t: "ot", chapters: 4 },
  { id: "1sa", en: "1 Samuel", am: "1ኛ ሳሙኤል", short: "1Sa", t: "ot", chapters: 31 },
  { id: "2sa", en: "2 Samuel", am: "2ኛ ሳሙኤል", short: "2Sa", t: "ot", chapters: 24 },
  { id: "1ki", en: "1 Kings", am: "1ኛ ነገሥት", short: "1Ki", t: "ot", chapters: 22 },
  { id: "2ki", en: "2 Kings", am: "2ኛ ነገሥት", short: "2Ki", t: "ot", chapters: 25 },
  { id: "1ch", en: "1 Chronicles", am: "1ኛ ዜና መዋዕል", short: "1Ch", t: "ot", chapters: 29 },
  { id: "2ch", en: "2 Chronicles", am: "2ኛ ዜና መዋዕል", short: "2Ch", t: "ot", chapters: 36 },
  { id: "ezr", en: "Ezra", am: "ዕዝራ", short: "Ezr", t: "ot", chapters: 10 },
  { id: "neh", en: "Nehemiah", am: "ነህምያ", short: "Neh", t: "ot", chapters: 13 },
  { id: "est", en: "Esther", am: "አስቴር", short: "Est", t: "ot", chapters: 10 },
  { id: "job", en: "Job", am: "ኢዮብ", short: "Job", t: "ot", chapters: 42 },
  { id: "psa", en: "Psalms", am: "መዝሙረ ዳዊት", short: "Psa", t: "ot", chapters: 150 },
  { id: "pro", en: "Proverbs", am: "ምሳሌ", short: "Pro", t: "ot", chapters: 31 },
  { id: "ecc", en: "Ecclesiastes", am: "መክብብ", short: "Ecc", t: "ot", chapters: 12 },
  { id: "sng", en: "Song of Solomon", am: "መኃልየ መኃልይ", short: "Sng", t: "ot", chapters: 8 },
  { id: "isa", en: "Isaiah", am: "ኢሳይያስ", short: "Isa", t: "ot", chapters: 66 },
  { id: "jer", en: "Jeremiah", am: "ኤርምያስ", short: "Jer", t: "ot", chapters: 52 },
  { id: "lam", en: "Lamentations", am: "ሰቆቃው ኤርምያስ", short: "Lam", t: "ot", chapters: 5 },
  { id: "ezk", en: "Ezekiel", am: "ሕዝቅኤል", short: "Ezk", t: "ot", chapters: 48 },
  { id: "dan", en: "Daniel", am: "ዳንኤል", short: "Dan", t: "ot", chapters: 12 },
  { id: "hos", en: "Hosea", am: "ሆሴዕ", short: "Hos", t: "ot", chapters: 14 },
  { id: "jol", en: "Joel", am: "ኢዮኤል", short: "Jol", t: "ot", chapters: 3 },
  { id: "amo", en: "Amos", am: "አሞጽ", short: "Amo", t: "ot", chapters: 9 },
  { id: "oba", en: "Obadiah", am: "አብድዩ", short: "Oba", t: "ot", chapters: 1 },
  { id: "jon", en: "Jonah", am: "ዮናስ", short: "Jon", t: "ot", chapters: 4 },
  { id: "mic", en: "Micah", am: "ሚክያስ", short: "Mic", t: "ot", chapters: 7 },
  { id: "nam", en: "Nahum", am: "ናሆም", short: "Nah", t: "ot", chapters: 3 },
  { id: "hab", en: "Habakkuk", am: "ዕንባቆም", short: "Hab", t: "ot", chapters: 3 },
  { id: "zep", en: "Zephaniah", am: "ሶፎንያስ", short: "Zep", t: "ot", chapters: 3 },
  { id: "hag", en: "Haggai", am: "ሐጌ", short: "Hag", t: "ot", chapters: 2 },
  { id: "zec", en: "Zechariah", am: "ዘካርያስ", short: "Zec", t: "ot", chapters: 14 },
  { id: "mal", en: "Malachi", am: "ሚልክያስ", short: "Mal", t: "ot", chapters: 4 },
  { id: "mat", en: "Matthew", am: "ማቴዎስ", short: "Mat", t: "nt", chapters: 28 },
  { id: "mrk", en: "Mark", am: "ማርቆስ", short: "Mrk", t: "nt", chapters: 16 },
  { id: "luk", en: "Luke", am: "ሉቃስ", short: "Luk", t: "nt", chapters: 24 },
  { id: "jhn", en: "John", am: "ዮሐንስ", short: "Jhn", t: "nt", chapters: 21 },
  { id: "act", en: "Acts", am: "የሐዋርያት ሥራ", short: "Act", t: "nt", chapters: 28 },
  { id: "rom", en: "Romans", am: "ሮሜ", short: "Rom", t: "nt", chapters: 16 },
  { id: "1co", en: "1 Corinthians", am: "1ኛ ቆሮንቶስ", short: "1Co", t: "nt", chapters: 16 },
  { id: "2co", en: "2 Corinthians", am: "2ኛ ቆሮንቶስ", short: "2Co", t: "nt", chapters: 13 },
  { id: "gal", en: "Galatians", am: "ገላትያ", short: "Gal", t: "nt", chapters: 6 },
  { id: "eph", en: "Ephesians", am: "ኤፌሶን", short: "Eph", t: "nt", chapters: 6 },
  { id: "php", en: "Philippians", am: "ፊልጵስዩስ", short: "Php", t: "nt", chapters: 4 },
  { id: "col", en: "Colossians", am: "ቆላስይስ", short: "Col", t: "nt", chapters: 4 },
  { id: "1th", en: "1 Thessalonians", am: "1ኛ ተሰሎንቄ", short: "1Th", t: "nt", chapters: 5 },
  { id: "2th", en: "2 Thessalonians", am: "2ኛ ተሰሎንቄ", short: "2Th", t: "nt", chapters: 3 },
  { id: "1ti", en: "1 Timothy", am: "1ኛ ጢሞቴዎስ", short: "1Ti", t: "nt", chapters: 6 },
  { id: "2ti", en: "2 Timothy", am: "2ኛ ጢሞቴዎስ", short: "2Ti", t: "nt", chapters: 4 },
  { id: "tit", en: "Titus", am: "ቲቶ", short: "Tit", t: "nt", chapters: 3 },
  { id: "phm", en: "Philemon", am: "ፊልሞና", short: "Phm", t: "nt", chapters: 1 },
  { id: "heb", en: "Hebrews", am: "ዕብራውያን", short: "Heb", t: "nt", chapters: 13 },
  { id: "jas", en: "James", am: "ያዕቆብ", short: "Jas", t: "nt", chapters: 5 },
  { id: "1pe", en: "1 Peter", am: "1ኛ ጴጥሮስ", short: "1Pe", t: "nt", chapters: 5 },
  { id: "2pe", en: "2 Peter", am: "2ኛ ጴጥሮስ", short: "2Pe", t: "nt", chapters: 3 },
  { id: "1jn", en: "1 John", am: "1ኛ ዮሐንስ", short: "1Jn", t: "nt", chapters: 5 },
  { id: "2jn", en: "2 John", am: "2ኛ ዮሐንስ", short: "2Jn", t: "nt", chapters: 1 },
  { id: "3jn", en: "3 John", am: "3ኛ ዮሐንስ", short: "3Jn", t: "nt", chapters: 1 },
  { id: "jud", en: "Jude", am: "ይሁዳ", short: "Jud", t: "nt", chapters: 1 },
  { id: "rev", en: "Revelation", am: "ራእይ", short: "Rev", t: "nt", chapters: 22 },
];

function fail(msg) {
  console.error("\nBUILD FAILED:", msg);
  process.exit(1);
}

function assert(cond, msg) {
  if (!cond) fail(msg);
}

function splitLines(text) {
  const lines = text.split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function readUtf8File(file) {
  let buf = fs.readFileSync(file);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) buf = buf.subarray(3);
  return splitLines(buf.toString("utf8"));
}

function readWin1252(file) {
  const buf = fs.readFileSync(file);
  const text = new TextDecoder("windows-1252").decode(buf);
  return splitLines(text);
}

function takeVerses(lines, label) {
  if (lines.length < VERSE_COUNT) fail(`${label} has ${lines.length} lines, need ${VERSE_COUNT}`);
  return lines.slice(0, VERSE_COUNT);
}

function loadCorpus() {
  fs.mkdirSync(srcDir, { recursive: true });
  let am, sera, kjv, web;
  if (fs.existsSync(UPLOADS.am)) {
    am = takeVerses(readUtf8File(UPLOADS.am), "Amharic");
    sera = takeVerses(readUtf8File(UPLOADS.sera), "SERA");
    kjv = takeVerses(readUtf8File(UPLOADS.kjv), "KJV");
    web = takeVerses(readWin1252(UPLOADS.web), "WEB");
  } else {
    am = takeVerses(readUtf8File(path.join(srcDir, "amharic.txt")), "Amharic source");
    sera = takeVerses(readUtf8File(path.join(srcDir, "sera.txt")), "SERA source");
    kjv = takeVerses(readUtf8File(path.join(srcDir, "kjv.txt")), "KJV source");
    web = takeVerses(readUtf8File(path.join(srcDir, "web.txt")), "WEB source");
  }
  if (!web[VERSE_COUNT - 1] || !web[VERSE_COUNT - 1].trim()) {
    web[VERSE_COUNT - 1] = WEB_REV_22_21;
  }
  fs.writeFileSync(path.join(srcDir, "amharic.txt"), am.join("\n") + "\n");
  fs.writeFileSync(path.join(srcDir, "sera.txt"), sera.join("\n") + "\n");
  fs.writeFileSync(path.join(srcDir, "kjv.txt"), kjv.join("\n") + "\n");
  fs.writeFileSync(path.join(srcDir, "web.txt"), web.join("\n") + "\n");
  return { am, sera, kjv, web };
}

function parseRef(rest) {
  let m;
  if ((m = rest.match(/^(\d+)\s*[:.]\s*(\d+)\s*[-:]\s*(\d+)/))) {
    return finish(rest, m, +m[1], +m[2], +m[3]);
  }
  if ((m = rest.match(/^(\d+)\s*[:.]\s*(\d+)/))) {
    return finish(rest, m, +m[1], +m[2], +m[2]);
  }
  if ((m = rest.match(/^(\d+)\s*-\s*(\d+)/))) {
    return finish(rest, m, 1, +m[1], +m[2]);
  }
  if ((m = rest.match(/^(\d+)\s*:(?!\s*\d)/))) {
    return finish(rest, m, +m[1], null, null);
  }
  if ((m = rest.match(/^(\d+)/))) {
    return finish(rest, m, null, +m[1], +m[1]);
  }
  return { ch: null, vs: null, ve: null, text: rest };
}

function undouble(n) {
  if (n == null || n <= 176) return n;
  const s = String(n);
  if (s.length % 2 === 0) {
    const half = s.slice(0, s.length / 2);
    if (half + half === s && +half >= 1 && +half <= 176) return +half;
  }
  return n;
}

function finish(rest, m, ch, vs, ve) {
  vs = undouble(vs);
  ve = undouble(ve);
  let text = rest.slice(m[0].length);
  if (text.startsWith("-")) text = text.slice(1);
  text = text.replace(/^[ \t\u00a0]+/, "");
  if (text.startsWith("፤") || text.startsWith("፡")) text = text.slice(1);
  return { ch, vs, ve, text };
}

function cleanSera(raw, verse) {
  let s = raw.replace(/^\uFEFF/, "").replace(/^\s+/, "");
  let prev;
  do {
    prev = s;
    s = s.replace(/^<:[^;]*;\s*/, "");
    s = s.replace(/^<:-?\d+\s*/, "");
    s = s.replace(/^<:/, "");
  } while (s !== prev);
  if (verse != null) {
    const leaked = s.match(new RegExp("^" + verse + "(?:\\s*;\\s*|\\s+)(?=[A-Za-z<])"));
    if (leaked) s = s.slice(leaked[0].length);
  }
  if (s.trim() === "[]") return "";
  s = s.replace(/\s*\[\]\s*/g, " ");
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<em>([^<]*)<\/em>/g, "«$1»");
  // Range markers sometimes sit mid-line (fil><:-2 …) after a broken tag.
  s = s.replace(/<:-?\d+/g, " ");
  s = s.replace(/<:/g, "");
  if (/[<>]/.test(s)) s = s.replace(/<\/?[^>]*>/g, "");
  s = s.replace(/^[^<\s]*>\s*/, "");
  s = s.replace(/\[\]/g, "");
  return s.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+$/g, "").replace(/^[ \t]+/g, "");
}

function plainEncoded(s) {
  return s
    .replace(/[\uE000\uE001\uE002\uE003\uE008\uE009]/g, "")
    .replace(/\uE006[tsb]/g, "")
    .replace(/\uE007/g, "")
    .replace(/\{[HG]\d+\}/g, "")
    .replace(/\uE004/g, "\n")
    .replace(/\uE005/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseMarked(line, state, dialect) {
  const runs = [];
  const footnotes = [];
  let inFn = false;
  let fnBuf = "";
  let iOn = false;
  let rOn = !!state.red;
  let aside = !!state.aside;
  let head = state.head;
  let headBuf = state.headBuf || "";
  let poem = !!state.poem;
  const pending = [];
  let unknown = null;

  function addText(t) {
    if (!t) return;
    if (inFn) {
      fnBuf += t;
      return;
    }
    if (head) {
      headBuf += t;
      return;
    }
    const pre = pending.splice(0, pending.length);
    const last = runs[runs.length - 1];
    if (last && !last.br && !last.head && !last.s && !pre.length && last.i === iOn && last.r === rOn && last.a === aside) {
      last.t += t;
      return;
    }
    const run = { t, i: iOn, r: rOn, a: aside };
    if (pre.length) run.pre = pre;
    runs.push(run);
  }

  function addStrong(code, before) {
    if (inFn || head) return;
    if (before || !runs.length || runs[runs.length - 1].br || runs[runs.length - 1].head) {
      pending.push(code);
      return;
    }
    const last = runs[runs.length - 1];
    last.s = last.s || [];
    last.s.push(code);
  }

  function closeHead() {
    const text = headBuf.replace(/\s+/g, " ").trim();
    if (text) runs.push({ head, t: text });
    head = null;
    headBuf = "";
  }

  const re = /<([^>]+)>|[^<]+/g;
  let match;
  while ((match = re.exec(line))) {
    if (match[1] == null) {
      addText(match[0]);
      continue;
    }
    const tag = match[1];
    if (tag === "FI" || tag === "i") {
      if (!inFn) iOn = true;
      continue;
    }
    if (tag === "Fi" || tag === "/i") {
      iOn = false;
      continue;
    }
    if (tag === "FR") {
      if (!inFn) rOn = true;
      continue;
    }
    if (tag === "Fr") {
      rOn = false;
      continue;
    }
    if (tag === "FO" || tag === "Fo") continue;
    if (tag === "RF") {
      inFn = true;
      fnBuf = "";
      continue;
    }
    if (tag === "Rf") {
      inFn = false;
      const note = fnBuf.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (note) footnotes.push(note);
      fnBuf = "";
      continue;
    }
    if (tag === "CM") {
      if (inFn) {
        fnBuf += " ";
        continue;
      }
      if (head) {
        headBuf += " ";
        continue;
      }
      runs.push({ br: "p" });
      continue;
    }
    if (tag === "CL") {
      if (head) {
        headBuf += " ";
        continue;
      }
      runs.push({ br: "l" });
      continue;
    }
    if (tag === "PP") {
      poem = true;
      continue;
    }
    if (tag === "Pp") {
      poem = false;
      continue;
    }
    if (tag === "WTf" || tag === "BN") continue;
    if (tag === "TH" || tag === "TS" || tag === "TB") {
      if (head) closeHead();
      head = tag === "TH" ? "t" : tag === "TS" ? "s" : "b";
      headBuf = "";
      continue;
    }
    if (tag === "Th" || tag === "Ts" || tag === "Tb") {
      closeHead();
      continue;
    }
    if (tag === "JR") {
      aside = true;
      continue;
    }
    if (tag === "JL") {
      aside = false;
      continue;
    }
    const strong = tag.match(/^W([HG])(\d+)(x)?$/);
    if (strong) {
      const code = (strong[1] === "H" ? "H" : "G") + strong[2];
      addStrong(code, !!strong[3]);
      continue;
    }
    unknown = tag;
    break;
  }

  if (unknown) return { error: unknown };
  if (inFn) {
    const note = fnBuf.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (note) footnotes.push(note);
  }
  if (head) {
    // Heading left open: keep it on this verse rather than dropping the words.
    closeHead();
  }
  if (pending.length) runs.push({ t: "", pre: pending.splice(0), i: iOn, r: rOn, a: aside });

  let paraAfter = false;
  while (runs.length) {
    const last = runs[runs.length - 1];
    if (last.br) {
      if (last.br === "p") paraAfter = true;
      runs.pop();
      continue;
    }
    if (!last.head && !last.pre && !last.s && !(last.t || "").trim()) {
      runs.pop();
      continue;
    }
    break;
  }

  const encoded = serialize(runs);
  state.red = rOn;
  state.aside = aside;
  state.poem = poem;
  state.head = null;
  state.headBuf = "";
  return {
    encoded,
    footnotes,
    paraAfter,
    poem: poem || encoded.includes(BR),
    italicLeft: iOn,
  };
}

function serialize(runs) {
  let out = "";
  let i = false;
  let r = false;
  let a = false;
  const set = (ni, nr, na) => {
    if (a && !na) out += A_OFF;
    if (r && !nr) out += OFF_R;
    if (i && !ni) out += OFF_I;
    if (!i && ni) out += ON_I;
    if (!r && nr) out += ON_R;
    if (!a && na) out += A_ON;
    i = ni;
    r = nr;
    a = na;
  };
  for (const run of runs) {
    if (run.br === "l") {
      set(false, r, false);
      out += BR;
      continue;
    }
    if (run.br === "p") {
      set(false, r, false);
      out += PARA;
      continue;
    }
    if (run.head) {
      set(false, false, false);
      out += H_ON + run.head + run.t + H_OFF;
      continue;
    }
    set(!!run.i, !!run.r, !!run.a);
    if (run.pre) for (const code of run.pre) out += `{${code}}`;
    out += run.t || "";
    if (run.s) for (const code of run.s) out += `{${code}}`;
  }
  set(false, false, false);
  return out;
}

function searchPlain(s) {
  return plainEncoded(s).replace(/\s+/g, " ").trim();
}

function build() {
  const expectChapters = BOOKS.reduce((n, b) => n + b.chapters, 0);
  assert(BOOKS.length === 66, `book list is ${BOOKS.length}`);
  assert(expectChapters === 1189, `expected chapter sum ${expectChapters}`);

  const { am, sera, kjv, web } = loadCorpus();
  const segments = [];
  let current = null;
  for (let i = 0; i < VERSE_COUNT; i++) {
    const line = am[i];
    const dot = line.indexOf(".");
    if (dot <= 0) fail(`Amharic line ${i + 1} has no book prefix: ${JSON.stringify(line.slice(0, 80))}`);
    const abbr = line.slice(0, dot);
    if (!current || current.abbr !== abbr) {
      current = { abbr, items: [] };
      segments.push(current);
    }
    current.items.push({
      i,
      rest: line.slice(dot + 1),
      sera: sera[i],
      kjv: kjv[i],
      web: web[i],
    });
  }
  assert(segments.length === 66, `found ${segments.length} books: ${segments.map((s) => s.abbr).join(" | ")}`);

  const kjvState = { red: false, aside: false, poem: false, head: null, headBuf: "" };
  const webState = { red: false, aside: false, poem: false, head: null, headBuf: "" };
  const built = [];
  let italicWarn = 0;
  const tagErrors = [];
  const mislabels = [];

  for (let b = 0; b < segments.length; b++) {
    const seg = segments[b];
    const meta = BOOKS[b];
    const verses = [];
    // Line order is the KJV verse sequence. Prefixes usually agree; a few
    // Amharic labels repeat an earlier number (2 Kings 14:22 is tagged 14:20).
    let ch = 1;
    let vs = 1;
    for (const item of seg.items) {
      const ref = parseRef(item.rest);
      if (labelAgrees(ref, ch, vs)) {
        // cursor already names this slot
      } else if (ref.ch === ch + 1 && (ref.vs === 1 || ref.vs == null || (ref.vs != null && ref.ve != null && ref.vs <= 1 && ref.ve >= 1))) {
        ch = ref.ch;
        vs = 1;
      } else if (vs === 1 && ch === 1 && ref.ch === 1) {
        // keep 1:1
      } else {
        item.mislabeled = `${ref.ch ?? "?"}:${ref.vs ?? "?"}${ref.ve && ref.ve !== ref.vs ? "-" + ref.ve : ""}`;
      }
      if (item.mislabeled) {
        mislabels.push(`${meta.short} ${ch}:${vs} labeled ${item.mislabeled} line ${item.i + 1}`);
      }
      const kj = parseMarked(item.kjv, kjvState, "kjv");
      const wb = parseMarked(item.web, webState, "web");
      if (kj.error) tagErrors.push(`KJV ${meta.id} ${ch}:${vs} <${kj.error}>`);
      if (wb.error) tagErrors.push(`WEB ${meta.id} ${ch}:${vs} <${wb.error}>`);
      if (kj.italicLeft || wb.italicLeft) italicWarn++;
      const amText = ref.text;
      const seraText = cleanSera(item.sera, vs);
      const row = {
        ch,
        vs,
        am: amText,
        sera: seraText,
        kjv: kj.encoded || "",
        web: wb.encoded || "",
        ref,
        seraEnd: seraRangeEnd(item.sera),
        kp: kj.paraAfter ? 1 : 0,
        wp: wb.paraAfter ? 1 : 0,
        poem: wb.poem ? 1 : 0,
        fn: kj.footnotes,
      };
      verses.push(row);
      vs += 1;
    }
    const counts = [];
    for (const row of verses) {
      while (counts.length < row.ch) counts.push(0);
      counts[row.ch - 1]++;
      if (counts[row.ch - 1] !== row.vs) {
        fail(`${meta.en} ${row.ch}:${row.vs} is not the next verse (count ${counts[row.ch - 1]})`);
      }
    }
    if (counts.length !== meta.chapters) {
      fail(`${meta.en} has ${counts.length} chapters, expected ${meta.chapters}`);
    }
    if (counts.some((n) => !n)) fail(`${meta.en} has an empty chapter`);

    // A merged paragraph occupies several verse slots. Copy its text onto every
    // slot and keep one range label (14-15) for the whole run.
    propagateMergedRanges(verses);

    built.push({ meta, abbr: seg.abbr, counts, verses });
  }

  if (mislabels.length) console.log("Mislabeled prefixes (line order kept):\n" + mislabels.join("\n"));
  if (tagErrors.length) fail(`Unknown markup:\n${tagErrors.slice(0, 12).join("\n")}`);
  if (kjvState.red || webState.red) fail(`Red-letter state still open at the end (kjv=${kjvState.red} web=${webState.red})`);

  let totalVerses = 0;
  let totalChapters = 0;
  const stray = [];
  const search = { am: [], sera: [], kjv: [], web: [] };
  for (const book of built) {
    totalChapters += book.counts.length;
    totalVerses += book.verses.length;
    for (const row of book.verses) {
      for (const [label, value] of [
        ["am", row.am],
        ["sera", row.sera],
        ["kjv", row.kjv],
        ["web", row.web],
      ]) {
        if (/<[/A-Za-z!]/.test(value) || /<\/?[A-Za-z]/.test(value)) {
          if (stray.length < 8) stray.push(`${book.meta.id} ${row.ch}:${row.vs} ${label}: ${value.slice(0, 120)}`);
        }
      }
      for (const note of row.fn) {
        if (/<[/A-Za-z]/.test(note) && stray.length < 8) stray.push(`fn ${book.meta.id} ${row.ch}:${row.vs}`);
      }
      search.am.push(row.am.replace(/\s+/g, " ").trim());
      search.sera.push(row.sera.replace(/«|»/g, "").replace(/\s+/g, " ").trim());
      search.kjv.push(searchPlain(row.kjv));
      search.web.push(searchPlain(row.web));
    }
  }
  if (stray.length) fail(`Stray markup:\n${stray.join("\n")}`);
  assert(totalVerses === VERSE_COUNT, `verse total ${totalVerses}`);
  assert(totalChapters === 1189, `chapter total ${totalChapters}`);
  for (const key of Object.keys(search)) {
    assert(search[key].length === VERSE_COUNT, `${key} search index ${search[key].length}`);
  }

  const ranges = {};
  for (const book of built) {
    const byChapter = {};
    for (const row of book.verses) {
      if (!row.rg) continue;
      const ch = String(row.ch);
      const label = `${row.rg[0]}-${row.rg[1]}`;
      byChapter[ch] = byChapter[ch] || {};
      byChapter[ch][String(row.vs)] = label;
    }
    if (Object.keys(byChapter).length) ranges[book.meta.id] = byChapter;
  }

  const catalog = {
    books: built.map((book) => ({
      id: book.meta.id,
      en: book.meta.en,
      am: book.meta.am,
      short: book.meta.short,
      abbr: book.abbr,
      t: book.meta.t,
      n: book.counts,
      verses: book.verses.length,
    })),
    ranges,
    totals: { books: 66, chapters: 1189, verses: VERSE_COUNT },
  };

  fs.mkdirSync(bookDir, { recursive: true });
  fs.mkdirSync(searchDir, { recursive: true });
  fs.mkdirSync(generatedDir, { recursive: true });
  for (const old of fs.readdirSync(bookDir)) fs.unlinkSync(path.join(bookDir, old));

  for (const book of built) {
    const chapters = book.counts.map(() => []);
    const vr = {};
    for (const row of book.verses) {
      const extra = {};
      if (row.rg) {
        extra.rg = row.rg;
        const ch = String(row.ch);
        vr[ch] = vr[ch] || {};
        vr[ch][String(row.vs)] = `${row.rg[0]}-${row.rg[1]}`;
      }
      if (row.kp) extra.kp = 1;
      if (row.wp) extra.wp = 1;
      if (row.poem) extra.poem = 1;
      if (row.fn.length) extra.fn = row.fn;
      const packed = [row.am, row.sera, row.kjv, row.web];
      if (Object.keys(extra).length) packed.push(extra);
      chapters[row.ch - 1].push(packed);
    }
    const payload = { id: book.meta.id, chapters };
    if (Object.keys(vr).length) payload.vr = vr;
    fs.writeFileSync(path.join(bookDir, `${book.meta.id}.json`), JSON.stringify(payload));
  }
  const catalogJson = JSON.stringify(catalog);
  fs.writeFileSync(path.join(bibleDir, "catalog.json"), catalogJson);
  fs.writeFileSync(path.join(generatedDir, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");
  for (const key of Object.keys(search)) {
    const blob = search[key].join("\u001e");
    fs.writeFileSync(path.join(searchDir, `${key}.dat`), blob);
  }

  const byId = Object.fromEntries(built.map((b) => [b.meta.id, b]));
  const at = (id, ch, vs) => byId[id].verses.find((v) => v.ch === ch && v.vs === vs);

  const gen11 = at("gen", 1, 1);
  assert(gen11.am === "በመጀመሪያ እግዚአብሔር ሰማይንና ምድርን ፈጠረ።", `Gen 1:1 Amharic ${JSON.stringify(gen11.am)}`);
  assert(!gen11.am.includes("ዘፍ"), "Gen 1:1 still has a prefix");
  assert(gen11.sera === "bemejemeriya IgziabhEr semaynna mdrn feTere::", `Gen 1:1 SERA ${JSON.stringify(gen11.sera)}`);
  assert(plainEncoded(gen11.kjv) === "In the beginning God created the heaven and the earth.", `Gen 1:1 KJV ${JSON.stringify(plainEncoded(gen11.kjv))}`);
  assert(gen11.kjv.includes("{H7225}") && gen11.kjv.includes("{H430}"), "Gen 1:1 missing Strong's");
  assert(plainEncoded(gen11.web) === "In the beginning God created the heavens and the earth.", `Gen 1:1 WEB ${JSON.stringify(plainEncoded(gen11.web))}`);
  assert(!gen11.web.includes("<"), "Gen 1:1 WEB tag");

  const gen12 = at("gen", 1, 2);
  assert(gen12.kjv.includes(ON_I) && gen12.kjv.includes(OFF_I), "Gen 1:2 KJV italics missing");
  assert(gen12.kp === 1, "Gen 1:2 KJV paragraph mark missing");
  assert(gen12.wp === 1, "Gen 1:2 WEB paragraph mark missing");
  assert(gen12.web.includes("\u2019"), "WEB curly apostrophe was lost");

  const gen15 = at("gen", 1, 5);
  assert(!plainEncoded(gen15.kjv).includes("Heb."), `Gen 1:5 footnote leaked: ${plainEncoded(gen15.kjv)}`);
  assert(gen15.fn.length > 0 && gen15.fn[0].includes("Heb."), "Gen 1:5 footnote missing");

  const gen110 = at("gen", 1, 10);
  assert(gen110.sera.includes("«i»") && !gen110.sera.includes("<"), `SERA em ${JSON.stringify(gen110.sera.slice(0, 80))}`);

  const ps = at("psa", 23, 1);
  assert(ps.am.length > 8 && !ps.am.startsWith("መዝ"), `Ps 23:1 Amharic ${JSON.stringify(ps.am)}`);
  assert(plainEncoded(ps.kjv).includes("my shepherd") && plainEncoded(ps.kjv).includes("shall not want"), plainEncoded(ps.kjv));
  assert(/yahweh|lord/i.test(plainEncoded(ps.web)), plainEncoded(ps.web));

  const jn = at("jhn", 3, 16);
  assert(jn.am.length > 20 && !jn.am.includes("ዮሐ.3"), `John 3:16 Amharic ${JSON.stringify(jn.am.slice(0, 40))}`);
  assert(plainEncoded(jn.kjv).includes("only begotten Son"), plainEncoded(jn.kjv));
  assert(jn.kjv.includes(ON_R), "John 3:16 KJV red letter missing");
  assert(/loved the world/i.test(plainEncoded(jn.web)), plainEncoded(jn.web));
  assert(jn.web.includes(ON_R), "John 3:16 WEB red letter missing");

  const rev = at("rev", 22, 21);
  assert(rev.am === "የጌታችን የኢየሱስ ክርስቶስ ጸጋ ከሁላችን ጋር ይሁን፤ አሜን።", `Rev 22:21 Amharic ${JSON.stringify(rev.am)}`);
  assert(plainEncoded(rev.kjv).startsWith("The grace") && plainEncoded(rev.kjv).includes("Amen"), plainEncoded(rev.kjv));
  assert(plainEncoded(rev.web) === WEB_REV_22_21, `Rev 22:21 WEB ${JSON.stringify(plainEncoded(rev.web))}`);
  assert(plainEncoded(at("rev", 22, 20).web).length > 20, "Rev 22:20 WEB empty");

  const luk = byId.luk.verses.filter((v) => v.ch === 1 && v.vs <= 4);
  assert(luk.length === 4 && luk.every((v) => v.rg && v.rg[0] === 1 && v.rg[1] === 4), "Luke 1:1-4 range was not grouped");
  assert(luk.every((v) => v.am === luk[0].am && v.am.trim()), "Luke 1:1-4 Amharic text was not copied to every verse");
  assert(luk.every((v) => v.sera === luk[0].sera && v.sera.trim()), "Luke 1:1-4 SERA text was not copied to every verse");
  assert(!/<:|\[\]/.test(luk[0].sera), `Luke 1 SERA artifact ${luk[0].sera.slice(0, 40)}`);

  const gen7 = [at("gen", 7, 2), at("gen", 7, 3)];
  assert(gen7.every((v) => v.rg && v.rg[0] === 2 && v.rg[1] === 3), "Genesis 7:2-3 range missing");
  assert(gen7[0].am === gen7[1].am && gen7[0].am.includes("ንጹሕ"), "Genesis 7:2-3 Amharic text differs");
  assert(gen7[0].sera === gen7[1].sera && gen7[0].sera.includes("kenSuh"), `Genesis 7 SERA ${gen7[0].sera.slice(0, 40)}`);
  assert(!/<:|\[\]/.test(gen7[0].sera + gen7[1].sera), "Genesis 7 SERA artifact");
  assert(plainEncoded(gen7[0].kjv) !== plainEncoded(gen7[1].kjv), "Genesis 7 KJV verses were merged");

  const mrk = [at("mrk", 1, 14), at("mrk", 1, 15)];
  assert(mrk[0].am === mrk[1].am && mrk[0].am.startsWith("ዮሐንስም"), `Mark 1:14-15 Amharic ${mrk[0].am.slice(0, 24)} / ${mrk[1].am.slice(0, 24)}`);
  assert(mrk[0].sera === mrk[1].sera && mrk[0].sera.startsWith("yohansm"), `Mark 1:14-15 SERA ${mrk[0].sera.slice(0, 24)}`);
  assert(mrk.every((v) => v.rg && v.rg[0] === 14 && v.rg[1] === 15), "Mark 1:14-15 range label missing");
  assert(!mrk.some((v) => /<:|\[\]|ማር\.1:14-15/.test(v.am + v.sera)), "Mark 1 range artifact");
  assert(plainEncoded(mrk[0].kjv) !== plainEncoded(mrk[1].kjv) && plainEncoded(mrk[0].web) !== plainEncoded(mrk[1].web), "Mark 1 English verses were merged");

  const gen14 = [at("gen", 14, 23), at("gen", 14, 24)];
  assert(gen14[0].am === gen14[1].am && gen14[0].am.trim() && gen14.every((v) => v.rg[0] === 23 && v.rg[1] === 24), "Genesis 14:23-24 range");

  const act = [at("act", 13, 40), at("act", 13, 41)];
  assert(act[0].am === act[1].am && act[0].am.includes("እንግዲህ"), "Acts 13:40-41 Amharic was not copied onto the mislabeled line");
  assert(act[0].sera === act[1].sera && act[0].sera.startsWith("Ingdih"), "Acts 13:40-41 SERA");
  assert(act.every((v) => v.rg && v.rg[0] === 40 && v.rg[1] === 41), "Acts 13:40-41 range");

  const pe = [at("1pe", 1, 1), at("1pe", 1, 2)];
  assert(pe[0].am === pe[1].am && pe[0].sera === pe[1].sera && pe[0].sera.startsWith("yeiyesus"), `1 Peter 1:1-2 SERA ${pe[0].sera.slice(0, 40)}`);

  // Two slots are blank in the 1954 source itself (not a merged range):
  // Jonah 1:17 is the English number for the sentence Amharic files as 2:1,
  // and John 21:16 has no sentence in the file.
  const sourceGaps = new Set(["Jon 1:17", "Jhn 21:16"]);
  const emptyAm = [];
  let ranged = 0;
  for (const book of built) {
    for (const row of book.verses) {
      if (row.rg) ranged++;
      if (!row.am.trim()) emptyAm.push(`${book.meta.short} ${row.ch}:${row.vs}`);
      if (row.sera.includes("<:") || row.sera.includes("[]")) fail(`${book.meta.short} ${row.ch}:${row.vs} SERA artifact ${JSON.stringify(row.sera.slice(0, 80))}`);
      if (/^\S+\.\d+[:.]\d+/.test(row.am)) fail(`${book.meta.short} ${row.ch}:${row.vs} still has a reference prefix`);
    }
  }
  const unexpected = emptyAm.filter((id) => !sourceGaps.has(id));
  if (unexpected.length) console.log("Empty Amharic verses:\n" + unexpected.join("\n"));
  assert(unexpected.length === 0, `${unexpected.length} empty Amharic verses remain outside known source gaps`);
  assert(emptyAm.length === sourceGaps.size, `expected only source gaps, found ${emptyAm.join(", ")}`);
  assert(ranged > 1000, `expected merged slots, found ${ranged}`);

  assert(byId["3jn"].counts.length === 1 && byId["3jn"].counts[0] === 14, "3 John should have 14 verses");
  assert(byId["2jn"].counts[0] === 13, "2 John should have 13 verses");
  assert(byId.rev.counts[21] === 21, "Revelation 22 should have 21 verses");
  assert(byId.psa.counts[118] === 176, `Psalm 119 has ${byId.psa.counts[118]} verses`);
  assert(byId.jhn.counts[2] === 36, "John 3 should have 36 verses");
  assert(byId.gen.counts[0] === 31, "Genesis 1 should have 31 verses");
  assert(byId["2ki"].counts[13] === 29, `2 Kings 14 has ${byId["2ki"].counts[13]} verses`);
  assert(/elath/i.test(plainEncoded(at("2ki", 14, 22).kjv)), `2Ki 14:22 ${plainEncoded(at("2ki", 14, 22).kjv)}`);
  assert(at("2ki", 14, 22).am.includes("ኤላት"), at("2ki", 14, 22).am);

  let nfcDiff = 0;
  for (const book of built) {
    for (const row of book.verses) if (row.am.normalize("NFC") !== row.am) nfcDiff++;
  }

  const sizes = {
    books: dirSize(bookDir),
    search: dirSize(searchDir),
  };
  console.log("Parsed 66 books, 1,189 chapters, 31,102 verses × 4 translations.");
  console.log(`Italic spans auto-closed: ${italicWarn}. Amharic NFC differences: ${nfcDiff}.`);
  console.log(`JSON ${fmt(sizes.books)}, search ${fmt(sizes.search)}.`);
  console.log("Spot checks: Gen 1:1, Gen 1:2, Gen 1:5, Gen 1:10, Ps 23:1, John 3:16, Luke 1:1–4, Rev 22:21.");
  console.log("Gen 1:1 WEB:", plainEncoded(gen11.web));
  console.log("Ps 23:1 AM:", ps.am);
  console.log("John 3:16 AM:", jn.am.slice(0, 72) + "…");
  console.log("Rev 22:21 WEB:", plainEncoded(rev.web));
}

function seraRangeEnd(raw) {
  const s = raw.replace(/^\uFEFF/, "").trimStart();
  const m = s.match(/^<:(-?\d+)/);
  if (!m) return null;
  const n = Math.abs(Number(m[1]));
  return n > 0 ? n : null;
}

function combineParts(parts) {
  const out = [];
  for (const part of parts) {
    const text = part.trim();
    if (!text || out.includes(text)) continue;
    out.push(text);
  }
  return out.join(" ");
}

function applyRange(verses, startIdx, endIdx, labelStart, labelEnd) {
  const slice = verses.slice(startIdx, endIdx);
  const am = combineParts(slice.map((v) => v.am));
  const sera = combineParts(slice.map((v) => v.sera));
  for (let k = startIdx; k < endIdx; k++) {
    if (am) verses[k].am = am;
    if (sera) verses[k].sera = sera;
    if (!verses[k].rg) verses[k].rg = [labelStart, labelEnd];
  }
}

function rangeCanFill(verses, startIdx, endIdx) {
  const base = verses[startIdx].rg;
  for (let k = startIdx + 1; k < endIdx; k++) {
    if (!verses[k].am.trim()) continue;
    if (!base || !verses[k].rg || verses[k].rg[0] !== base[0] || verses[k].rg[1] !== base[1]) return false;
  }
  return endIdx > startIdx + 1;
}

function propagateMergedRanges(verses) {
  let i = 0;
  while (i < verses.length) {
    const ref = verses[i].ref;
    if (ref.vs == null || ref.ve == null || ref.ve <= ref.vs) {
      i++;
      continue;
    }
    let j = i + 1;
    while (j < verses.length && verses[j].ch === verses[i].ch && sameLabel(verses[j].ref, ref)) j++;
    if (j > i + 1) applyRange(verses, i, j, ref.vs, ref.ve);
    i = j > i ? j : i + 1;
  }

  for (i = 0; i < verses.length; i++) {
    const end = verses[i].seraEnd;
    if (end == null || end <= verses[i].vs) continue;
    if (verses[i].rg && verses[i].rg[1] !== end) continue;
    let j = i + 1;
    while (j < verses.length && verses[j].ch === verses[i].ch && verses[j].vs <= end) j++;
    if (verses[j - 1].vs !== end) continue;
    if (!rangeCanFill(verses, i, j)) continue;
    applyRange(verses, i, j, verses[i].rg ? verses[i].rg[0] : verses[i].vs, end);
  }
}

function labelAgrees(ref, ch, vs) {
  if (ref.ch != null && ref.ch !== ch) return false;
  if (ref.vs == null) return ref.ch === ch;
  if (ref.ch == null) return ref.vs === vs;
  const ve = ref.ve ?? ref.vs;
  return vs >= ref.vs && vs <= ve;
}

function sameLabel(a, b) {
  return a.ch === b.ch && a.vs === b.vs && a.ve === b.ve;
}

function dirSize(dir) {
  return fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
}

function fmt(n) {
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

build();
