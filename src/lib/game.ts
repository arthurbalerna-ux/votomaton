import {
  fnv1a,
  prngFromHex,
  mixSeed,
  generateResult,
  type Input,
} from "./result/engine.ts";
export const families = [
  "extreme_gauche",
  "gauche",
  "centre",
  "droite",
  "extreme_droite",
  "ovni",
];
export const labels = [
  "Extrême gauche",
  "Gauche",
  "Centre",
  "Droite",
  "Extrême droite",
  "Hors cadre",
];
export function shuffle<T>(list: T[], rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function seed(s: string) {
  return prngFromHex(
    [0, 1, 2, 3]
      .map((i) =>
        fnv1a(i + s)
          .toString(16)
          .padStart(8, "0"),
      )
      .join(""),
  );
}
export function draw(input: Input) {
  const key = mixSeed(input.photoHash, input.answers, input.reroll || 0);
  const x = seed("rare" + key)();
  return {
    ...generateResult(input),
    key,
    rarity: x < 0.03 ? "Mythique" : x < 0.2 ? "Rare" : "Commun",
  };
}
export function points(run: number, seconds: number) {
  return run
    ? 10 * (run >= 5 ? 3 : run >= 3 ? 2 : 1) + (seconds < 5 ? 2 : 0)
    : 0;
}
export function grid(hits: boolean[]) {
  return hits.map((h) => (h ? "🟩" : "🟥")).join("");
}
export function clean(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}
export function aliasOK(s: string, blocked: string[]) {
  const key = clean(s);
  return (
    s.length <= 20 &&
    key.length >= 2 &&
    /^[a-zÀ-ÿ0-9 '’-]+$/i.test(s) &&
    !blocked.some((b) => key.includes(clean(b)))
  );
}
export function tableOK(names: string[], ok: boolean, b: string[]) {
  return (
    ok &&
    names.length >= 2 &&
    names.length <= 12 &&
    names.every((s) => !s || aliasOK(s, b))
  );
}
export function newsletter(email: string, ok: boolean) {
  return ok && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? {
        email,
        version: "NEWSLETTER_CONSENT_V1",
        at: Date.now(),
        source: "app",
        status: "pending",
      }
    : null;
}
export function clashScore(i: number, fast: boolean) {
  return 1 + (i % 3) + Number(fast);
}
