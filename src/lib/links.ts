import { aliasOK, clashScore } from "./game.ts";
type Line = { candidateId: string; percent: number };
export type Challenge =
  | { kind: "d"; alias: string; lines: Line[]; guess: number }
  | { kind: "duel"; moves: number[]; score: number }
  | { kind: "vs"; alias: string; lines: Line[] }
  | { kind: "clan"; tribe: string; code: string };
const chars =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function encode(s: string) {
  const bytes = encodeURIComponent(s).replace(
    /%([0-9A-F]{2})/g,
    (_, hex: string) => String.fromCharCode(parseInt(hex, 16)),
  );
  let out = "",
    n = 0,
    b = 0;
  for (const c of bytes) {
    b = (b << 8) | c.charCodeAt(0);
    n += 8;
    while (n >= 6) {
      n -= 6;
      out += chars[(b >> n) & 63];
    }
  }
  return out + (n ? chars[(b << (6 - n)) & 63] : "");
}
function decode(s: string) {
  let out = "",
    n = 0,
    b = 0;
  for (const c of s) {
    b = (b << 6) | chars.indexOf(c);
    n += 6;
    if (n >= 8) {
      n -= 8;
      out += String.fromCharCode((b >> n) & 255);
    }
  }
  const v = decodeURIComponent(
    Array.from(
      out,
      (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"),
    ).join(""),
  );
  if (encode(v) !== s) throw Error();
  return v;
}
// Stable identifiers for links already shared. Append new entries only.
const wireIds: string[] = [
  "arthaud",
  "kazib",
  "labib",
  "melenchon",
  "glucksmann",
  "roussel",
  "batho",
  "attal",
  "philippe",
  "becht",
  "villepin",
  "retailleau",
  "lisnard",
  "lepen",
  "zemmour",
  "philippot",
  "dupontaignan",
  "asselineau",
  "lalanne",
  "branco",
  "polony",
  "riner",
  "markovic",
  "durif",
  "autres_declares",
];
const wire = (id: string) => (wireIds.includes(id) ? wireIds.indexOf(id) : id);
export function pack(c: Challenge) {
  return encode(
    JSON.stringify([
      c.kind === "d" ? 2 : c.kind === "vs" ? 3 : c.kind === "clan" ? 4 : 1,
      Math.floor(Date.now() / 1000),
      ...(c.kind === "d"
        ? [
            c.alias,
            c.lines.map((l) => [wire(l.candidateId), l.percent]),
            c.guess,
          ]
        : c.kind === "vs"
          ? [c.alias, c.lines.map((l) => [wire(l.candidateId), l.percent])]
          : c.kind === "clan"
            ? [c.tribe, c.code]
            : [c.moves, c.score]),
    ]),
  );
}
export function unpack(
  kind: string,
  code: string,
  ids: string[],
  blocked: string[],
): Challenge | null {
  try {
    if (!/^[a-zA-Z0-9_-]{1,250}$/.test(code)) return null;
    const a = JSON.parse(decode(code));
    if (!Array.isArray(a)) return null;
    const [v, t, x, encoded, g] = a;
    const y =
      (v === 2 && kind === "d") || (v === 3 && kind === "vs")
        ? Array.isArray(encoded)
          ? encoded.map((line) =>
              Array.isArray(line) && line.length === 2
                ? [
                    typeof line[0] === "number" ? wireIds[line[0]] : line[0],
                    line[1],
                  ]
                : null,
            )
          : encoded
        : encoded;
    if (
      (v !== 1 &&
        !(v === 2 && kind === "d") &&
        !(v === 3 && kind === "vs") &&
        !(v === 4 && kind === "clan")) ||
      !Number.isSafeInteger(t) ||
      t < 1 ||
      t > Date.now() / 1000 + 86400
    )
      return null;
    if (
      kind === "clan" &&
      v === 4 &&
      a.length === 4 &&
      typeof x === "string" &&
      /^[a-z0-9_]{2,24}$/.test(x) &&
      typeof encoded === "string" &&
      /^[A-Z0-9]{4,8}$/.test(encoded)
    )
      return { kind, tribe: x, code: encoded };
    if (
      kind === "vs" &&
      v === 3 &&
      a.length === 4 &&
      typeof x === "string" &&
      aliasOK(x, blocked) &&
      Array.isArray(y) &&
      y.length >= 3 &&
      y.length <= 5 &&
      y.every(
        (l) =>
          Array.isArray(l) &&
          l.length === 2 &&
          ids.includes(l[0]) &&
          typeof l[1] === "number" &&
          l[1] > 0,
      ) &&
      new Set(y.map((l) => l[0])).size === y.length
    )
      return {
        kind,
        alias: x,
        lines: y.map(([candidateId, percent]) => ({
          candidateId,
          percent: Math.round(percent),
        })),
      };
    if (
      kind === "duel" &&
      a.length === 4 &&
      Array.isArray(x) &&
      x.length === 3 &&
      new Set(x).size === 3 &&
      x.every((i) => Number.isInteger(i) && i >= 0 && i < 24)
    ) {
      const min = x.reduce(
        (s: number, i: number) => s + clashScore(i, false),
        0,
      );
      if (Number.isInteger(y) && y >= min && y <= min + 3)
        return { kind, moves: x, score: y };
    }
    if (
      kind !== "d" ||
      a.length !== 5 ||
      typeof x !== "string" ||
      !aliasOK(x, blocked) ||
      !Array.isArray(y) ||
      y.length < 3 ||
      y.length > 5 ||
      ![-1, 0, 1].includes(g)
    )
      return null;
    if (
      !y.every(
        (l) =>
          Array.isArray(l) &&
          l.length === 2 &&
          ids.includes(l[0]) &&
          Number.isInteger(l[1]) &&
          l[1] > 0,
      ) ||
      new Set(y.map((l) => l[0])).size !== y.length ||
      y.reduce((s, l) => s + l[1], 0) !== 100
    )
      return null;
    return {
      kind,
      alias: x,
      lines: y.map(([candidateId, percent]) => ({ candidateId, percent })),
      guess: g,
    };
  } catch {
    return null;
  }
}
