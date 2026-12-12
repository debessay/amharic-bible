import type { ReactNode } from "react";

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

export function Marked({
  text,
  strongs,
  redLetter,
}: {
  text: string;
  strongs: boolean;
  redLetter: boolean;
}) {
  const nodes: ReactNode[] = [];
  let i = 0;
  let italic = false;
  let red = false;
  let aside = false;
  let buf = "";
  let key = 0;

  const flush = () => {
    if (!buf) return;
    const cls = [italic ? "it" : "", redLetter && red ? "wj" : "", aside ? "aside" : ""].filter(Boolean).join(" ");
    nodes.push(
      cls ? (
        <span key={key++} className={cls}>
          {buf}
        </span>
      ) : (
        <span key={key++}>{buf}</span>
      ),
    );
    buf = "";
  };

  while (i < text.length) {
    const ch = text[i];
    if (ch === ON_I) {
      flush();
      italic = true;
      i++;
      continue;
    }
    if (ch === OFF_I) {
      flush();
      italic = false;
      i++;
      continue;
    }
    if (ch === ON_R) {
      flush();
      red = true;
      i++;
      continue;
    }
    if (ch === OFF_R) {
      flush();
      red = false;
      i++;
      continue;
    }
    if (ch === A_ON) {
      flush();
      aside = true;
      i++;
      continue;
    }
    if (ch === A_OFF) {
      flush();
      aside = false;
      i++;
      continue;
    }
    if (ch === BR) {
      flush();
      nodes.push(<br key={key++} />);
      i++;
      continue;
    }
    if (ch === PARA) {
      flush();
      nodes.push(<span key={key++} className="pgap" />);
      i++;
      continue;
    }
    if (ch === H_ON) {
      flush();
      const kind = text[i + 1] ?? "t";
      const end = text.indexOf(H_OFF, i + 2);
      const body = text.slice(i + 2, end === -1 ? text.length : end);
      nodes.push(
        <span key={key++} className={`vhead ${kind}`}>
          {body}
        </span>,
      );
      i = end === -1 ? text.length : end + 1;
      continue;
    }
    if (ch === "{") {
      const m = /^\{([HG]\d+)\}/.exec(text.slice(i));
      if (m) {
        flush();
        if (strongs) {
          nodes.push(
            <sup key={key++} className="sn">
              {m[1]}
            </sup>,
          );
        }
        i += m[0].length;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return <>{nodes}</>;
}

export function SeraText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, li) => (
        <span key={li}>
          {li > 0 && <br />}
          {line.split(/(«[^»]*»)/).map((part, pi) =>
            part.startsWith("«") && part.endsWith("»") ? (
              <i key={pi}>{part.slice(1, -1)}</i>
            ) : (
              <span key={pi}>{part}</span>
            ),
          )}
        </span>
      ))}
    </>
  );
}
