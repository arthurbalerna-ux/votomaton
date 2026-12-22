import { readFileSync as read, globSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  generateResult as ref,
  loadCandidates,
} from "../reference/generateResult.mjs";
import { generateResult } from "../src/lib/result/engine.ts";
import {
  draw,
  grid,
  points,
  newsletter,
  tableOK,
  aliasOK,
  shuffle,
  seed,
  families,
} from "../src/lib/game.ts";
import { pack, unpack } from "../src/lib/links.ts";
import { silence } from "../src/config/dates.ts";
import { calculate, polarize } from "../src/v3/engine.ts";
import {
  compatibility,
  compareRoast,
  roastProductId,
} from "../src/lib/viral.ts";
import { muxMjpegAvi } from "../src/lib/avi.ts";
const json = (f) => JSON.parse(read(f, "utf8"));
const candidates = loadCandidates("candidats.json").filter(
    (c) => c.active_for_scoring,
  ),
  ids = candidates.map((c) => c.id);
const counts = Object.fromEntries(ids.map((i) => [i, 0])),
  rare = { Commun: 0, Rare: 0, Mythique: 0 };
const vectors = json("tests/vectors.json");
for (const c of candidates) {
  assert(c.source_url && families.includes(c.family));
  assert.equal(c.roast_lines.length, 6);
  assert.equal(c.user_roasts.length, 5);
  for (const l of [...c.roast_lines, ...c.user_roasts])
    assert(
      l.length <= 160 && !/connard|salope|handicapé|enfoiré|enculé/i.test(l),
      l,
    );
}
for (const { input, output } of vectors) {
  const a = { ...input, candidates };
  assert.deepEqual(generateResult(a), output);
  assert.notDeepEqual(generateResult({ ...a, reroll: a.reroll + 1 }), output);
}
for (let i = 0; i < 100000; i++) {
  const a = {
    photoHash: createHash("sha256")
      .update("voto" + i)
      .digest("hex"),
    answers: [],
    candidates,
  };
  const r = draw(a),
    l = r.lines;
  if (i < 250) {
    assert.deepEqual(generateResult(a), ref(a));
    a.balanceMode = "family";
    assert.deepEqual(generateResult(a), ref(a));
  }
  assert.equal(
    l.reduce((s, k) => s + k.percent, 0),
    100,
  );
  assert(l.every((v) => Number.isInteger(v.percent) && v.percent >= 1));
  assert(
    l.length >= 3 &&
      l.length <= 5 &&
      new Set(l.map((k) => k.candidateId)).size === l.length,
  );
  assert(l[0].percent >= 38 && l[0].percent <= 78);
  counts[l[0].candidateId]++;
  rare[r.rarity]++;
}
const values = Object.values(counts);
console.log(
  "100 000 tirages • min/max",
  Math.min(...values),
  Math.max(...values),
  rare,
);
assert(values.every((n) => n >= 3600 && n <= 4400));
assert(
  Math.abs(rare.Mythique - 3000) < 300 && Math.abs(rare.Rare - 17000) < 600,
);
for (const [a, b] of [
  ["04-17", "04-18"],
  ["05-01", "05-02"],
]) {
  const start = Date.parse("2027-" + a + "T00:00:00+02:00"),
    end = Date.parse("2027-" + b + "T20:00:00+02:00");
  assert(
    !silence(start - 1) &&
      silence(start) &&
      silence(end - 1) &&
      !silence(end) &&
      !silence(end + 60000),
  );
}
const blocked = ["mélenchon", "macron", "lepen"];
assert(!aliasOK("E. Macron", blocked) && !aliasOK("Le Pen", blocked));
assert(
  tableOK(["", "Bob"], true, blocked) &&
    !tableOK(["", "Bob"], false, blocked) &&
    !tableOK([""], true, blocked) &&
    !tableOK(Array(13).fill(""), true, blocked),
);
assert(!newsletter("a@b.fr", false));
assert.equal(newsletter("a@b.fr", true).status, "pending");
assert.equal(points(3, 4), 22);
assert.equal(points(5, 5), 30);
assert.equal(points(0, 1), 0);
assert.equal(grid([true, false]), "🟩🟥");
for (const a of [
  { kind: "d", alias: "Pépé", guess: -1, lines: vectors[0].output.lines },
  { kind: "duel", moves: [0, 1, 2], score: 8 },
]) {
  const code = pack(a);
  assert.deepEqual(unpack(a.kind, code, ids, blocked), a);
  for (const s of [
    "!",
    code + "a",
    "z".repeat(251),
    Buffer.from("[2,0]").toString("base64url"),
  ])
    assert(!unpack(a.kind, s, ids, blocked));
}
const cards = json("data/quiz-cards.json").cards;
assert.equal(cards.length, 50);
for (const f of families.slice(0, 5))
  assert.equal(cards.filter((c) => c.family === f).length, 10);
assert.deepEqual(
  shuffle(cards, seed("2026-12-14")),
  shuffle(cards, seed("2026-12-14")),
);
assert(
  !/face-detector|ml-kit|tensorflow|mediapipe|face-api|fast-tflite/.test(
    read("package.json", "utf8"),
  ),
);
const src = globSync("{src,app}/**/*.{tsx,ts}")
  .filter((f) => f !== "src/lib/backend.ts")
  .map((f) => read(f, "utf8"))
  .join("\n");
assert(
  !/\b(fetch|upload|XMLHttpRequest)\b|analyse faciale|reconnaissance|ton visage révèle|prédiction/i.test(
    src,
  ),
);
assert(
  !/photo|hash|alias|candidate|result|FormData/i.test(
    read("src/lib/backend.ts", "utf8"),
  ),
);
assert(src.includes("100 % PARODIQUE — PAS UN SONDAGE"));
console.log("Contrôles du moteur, des données, des défis et des garde-fous OK");

const longChallenge = {
  kind: "d",
  alias: "É".repeat(20),
  guess: 0,
  lines: ids.slice(-5).map((candidateId) => ({ candidateId, percent: 20 })),
};
assert(pack(longChallenge).length <= 250);
assert.deepEqual(unpack("d", pack(longChallenge), ids, blocked), longChallenge);
const oldChallenge = Buffer.from(
  JSON.stringify([
    1,
    100,
    "Bob",
    longChallenge.lines.map((l) => [l.candidateId, l.percent]),
    -1,
  ]),
).toString("base64url");
assert.equal(unpack("d", oldChallenge, ids, blocked)?.alias, "Bob");

const matrix = json("data/quiz-matrix.json");
const calib = json("data/calibration.json");
const tags = json("data/roast-tags.json").tags;
for (const [id, tag] of Object.entries(tags)) {
  const words = tag.tag.trim().split(/\s+/);
  assert(words.length >= 2 && words.length <= 5, id + " " + tag.tag);
}
const answers = Array.from({ length: 10 }, (_, i) => ({ o: i % 4 }));
const full = calculate({
  matrix,
  calib,
  answers,
  priorities: answers.map(() => false),
  photoHashHex: "ab".repeat(16),
});
const top = full.lines.find((l) => l.id === full.winner);
assert(top.percent >= 50 && top.percent <= 75.5, "n1 " + top.percent);
assert.equal(full.lines.filter((l) => !l.unranked)[0].id, full.winner);
const expressAnswers = Array(10).fill(null);
expressAnswers[0] = { o: 0 };
expressAnswers[2] = { o: 3 };
expressAnswers[7] = { o: 1 };
const express = calculate({
  matrix,
  calib,
  answers: expressAnswers,
  priorities: expressAnswers.map(() => false),
});
assert(express.winner);
assert(express.lines.find((l) => l.id === express.winner).percent >= 50);
const ranked = polarize([
  { id: "a", percent: 22, unranked: false, questions_in_common: 4 },
  { id: "b", percent: 20, unranked: false, questions_in_common: 4 },
  { id: "c", percent: 18, unranked: false, questions_in_common: 4 },
  { id: "j", percent: 4, unranked: true, questions_in_common: 0 },
]);
assert.equal(ranked[0].id, "a");
assert(ranked[0].percent >= 50);
const vs = {
  kind: "vs",
  alias: "Pote",
  lines: ids.slice(0, 5).map((candidateId, i) => ({
    candidateId,
    percent: 60 - i * 8,
  })),
};
assert.deepEqual(unpack("vs", pack(vs), ids, blocked), vs);
const clan = { kind: "clan", tribe: "lfi", code: "ABC123" };
assert.deepEqual(unpack("clan", pack(clan), ids, blocked), clan);
assert.equal(roastProductId, "votomaton.roast.sansfiltre");
assert(
  compatibility([{ id: "a", percent: 60 }], [{ id: "a", percent: 55 }]).sameTop,
);
assert(compareRoast(20, false).length > 10);
const avi = muxMjpegAvi(
  [new Uint8Array([0xff, 0xd8, 0xff, 0xd9])],
  1080,
  1920,
  8,
);
assert.equal(String.fromCharCode(...avi.slice(0, 4)), "RIFF");
console.log("V3 polarisé, express, clans, tags et export OK");
