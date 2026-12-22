import { generateResult, loadCandidates, FAMILIES } from "./generateResult.mjs";
import { randomBytes } from "node:crypto";
const cands = loadCandidates(new URL("../candidats.json", import.meta.url));
const N = 200000;
for (const mode of ["candidate", "family"]) {
  const topFam = Object.fromEntries(FAMILIES.map((f) => [f, 0])), topCand = {};
  let bad = 0, maxTop = 0, minTop = 100;
  for (let i = 0; i < N; i++) {
    const hash = randomBytes(32).toString("hex");
    const r = generateResult({ photoHash: hash, answers: [{ questionId: "q1", choiceId: String(i % 2) }], reroll: 0, candidates: cands, balanceMode: mode });
    const sum = r.lines.reduce((s, l) => s + l.percent, 0);
    if (sum !== 100 || r.lines.some((l) => l.percent < 1)) bad++;
    topFam[r.family]++; topCand[r.lines[0].candidateId] = (topCand[r.lines[0].candidateId] || 0) + 1;
    maxTop = Math.max(maxTop, r.lines[0].percent); minTop = Math.min(minTop, r.lines[0].percent);
  }
  const vals = Object.values(topCand).map((v) => 100 * v / N);
  console.log("mode:", mode, "| N =", N, "| sommes invalides:", bad, "| top% min/max:", minTop, maxTop);
  console.log("  1er par famille (%):", Object.fromEntries(FAMILIES.map((f) => [f, (100 * topFam[f] / N).toFixed(2)])));
  console.log("  1er par candidat (% min/max):", Math.min(...vals).toFixed(2), Math.max(...vals).toFixed(2), "| nb candidats:", vals.length);
}
const h = "ab".repeat(32);
const a = JSON.stringify(generateResult({ photoHash: h, answers: [], reroll: 0, candidates: cands }));
const b = JSON.stringify(generateResult({ photoHash: h, answers: [], reroll: 0, candidates: cands }));
const c = JSON.stringify(generateResult({ photoHash: h, answers: [], reroll: 1, candidates: cands }));
console.log("déterministe:", a === b, "| reroll change:", a !== c);
