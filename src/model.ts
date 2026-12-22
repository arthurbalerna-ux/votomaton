import db from "../candidats.json";
import { seed, draw, shuffle } from "./lib/game";
import { flags } from "./config/flags";
import type { Answer } from "./lib/result/engine";
import lab from "../data/scan-lab.json";
import xmas from "../data/christmas-mode.json";
import questions from "../data/questions.json";
export const all = [...db.candidates, db.generic_tribe];
export const candidate = (id: string) =>
  all.find((c) => c.id === id) ?? {
    ...db.generic_tribe,
    name: "Candidat retiré de la course",
  };
export const blocked = [
  ...all.map((c) => c.id),
  ...db.watchlist_inactive.map((c) => c.name),
  ...db.other_declared_no_roast,
  ...[...all, ...db.watchlist_inactive]
    .map((c) => c.name.split(" ").pop()!)
    .filter((n) => n.length > 3),
  "macron",
  "bardella",
  "sarkozy",
  "hollande",
  "bayrou",
  "trump",
  "poutine",
  "mbappe",
  "taylor swift",
  "beyonce",
  "rihanna",
  "messi",
  "ronaldo",
  "elon musk",
  "putain",
  "connard",
  "salope",
  "encule",
  "hitler",
];
export const qs = questions.questions;
export const frames = ["", "🎅", "🗳️", "🥽", "SUSPECT"];
export type Mode = "Moi" | "Un pote" | "Noël" | "Oncle";
export function result(hash: string, answers: Answer[], reroll: number) {
  const r = draw({
    photoHash: hash,
    answers,
    reroll,
    candidates: all,
    balanceMode: flags.balance.mode,
  });
  const c = candidate(r.lines[0].candidateId),
    rnd = seed("lab" + r.key);
  const convive = qs
    .find((q) => q.id === answers[0]?.questionId)
    ?.choices.find((a) => a.id === answers[0]?.choiceId)?.roast;
  const jokes = shuffle(c.user_roasts, rnd);
  return {
    ...r,
    c,
    joke: jokes[0],
    roast: [
      convive || jokes[1],
      jokes[0],
      r.rarity === "Mythique"
        ? "Tu es d’une rareté mythique. Ton oncle est jaloux."
        : "",
    ].join(" "),
    steps: shuffle(lab.lab_steps, rnd).slice(0, 5),
    gauges: shuffle(lab.gauges, rnd)
      .slice(0, 5)
      .map((g) => ({ label: g.label, n: Math.floor(rnd() * 101) })),
  };
}
export type Verdict = ReturnType<typeof result>;
export function feast(hash: string, names: string[]) {
  const salt = names.map((choiceId, i) => ({
    questionId: String(i),
    choiceId,
  }));
  const rand = seed(hash + JSON.stringify(salt)),
    titles = shuffle(
      [
        ...xmas.group_ranks,
        "Ministre des restes",
        "Sénateur du canapé",
        "Ambassadeur du digestif",
      ],
      rand,
    );
  return shuffle(names, rand).map((name, i) => ({
    name,
    title: titles[i],
    r: result(hash, salt, i),
    phrase: shuffle(xmas.spoil_lines, rand)[0].replace("{name}", name),
  }));
}
