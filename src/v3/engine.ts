export type Answer = { o: number } | null;
export type Measure = {
  title: string;
  kind?: string | null;
  date?: string | null;
  doc?: string | null;
};
export type Cell = {
  documented: boolean;
  scores: (number | null)[] | null;
  measures?: Measure[];
  confidence?: string | null;
  source_url?: string | null;
  needs_verification?: boolean;
};
export type Matrix = {
  candidates: Record<string, { tier: string; cells: Cell[] }>;
};
type Detail = {
  q: number;
  option: number;
  score: number;
  weight: number;
  cell: Cell;
};
type Input = {
  matrix: Matrix;
  calib: { offsets: Record<string, number> };
  answers: Answer[];
  priorities: boolean[];
  photoHashHex?: string;
  reroll?: number;
};
function fnv(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
export function randomFrom(seed: string) {
  let a = fnv(seed),
    b = fnv(seed + "b"),
    c = fnv(seed + "c"),
    d = fnv(seed + "d");
  return () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
export function rankedRows({ matrix, calib, answers, priorities }: Input) {
  return Object.entries(matrix.candidates)
    .filter(([, c]) => c.tier === "classified")
    .map(([id, c]) => {
      const details: Detail[] = [];
      let total = 0,
        weights = 0;
      c.cells.forEach((cell, i) => {
        const a = answers[i];
        if (!a || !cell.documented) return;
        const weight = priorities[i] ? 2 : 1,
          score = Number(cell.scores?.[a.o]) / 3;
        total += weight * score;
        weights += weight;
        details.push({ q: i + 1, option: a.o, weight, score, cell });
      });
      return {
        id,
        affinity: (total + 0.75) / (weights + 1.5) + (calib.offsets[id] ?? 0),
        details,
      };
    });
}
export function polarize(
  lines: {
    id: string;
    percent: number;
    unranked: boolean;
    questions_in_common: number;
  }[],
) {
  const ranked = lines.filter((l) => !l.unranked);
  const joker = lines.find((l) => l.unranked);
  const raw = ranked.map((l) => l.percent);
  const total = raw.reduce((s, n) => s + n, 0) || 1;
  const shares = raw.map((n) => n / total);
  const gamma = 2.2;
  const powered = shares.map((s) => Math.pow(Math.max(s, 1e-9), gamma));
  const psum = powered.reduce((s, n) => s + n, 0) || 1;
  let next = powered.map((n) => n / psum);
  const lead = shares[0] - (shares[1] ?? 0);
  const target = Math.min(
    0.75,
    Math.max(
      0.5,
      0.5 + lead * 2.4 + (shares[0] - 1 / Math.max(ranked.length, 1)) * 0.8,
    ),
  );
  if (next[0] < target) {
    const rest = 1 - target;
    const restSum = next.slice(1).reduce((s, n) => s + n, 0) || 1;
    next = [target, ...next.slice(1).map((n) => (n / restSum) * rest)];
  } else if (next[0] > 0.75) {
    const extra = next[0] - 0.75;
    const restSum = next.slice(1).reduce((s, n) => s + n, 0) || 1;
    next = [0.75, ...next.slice(1).map((n) => n + extra * (n / restSum))];
  }
  const jokerShare = joker
    ? Math.min(0.06, Math.max(0.02, joker.percent / 100))
    : 0;
  const scale = 1 - jokerShare;
  const polarized = ranked.map((line, i) => ({
    ...line,
    percent: Math.round(next[i] * scale * 1000) / 10,
  }));
  if (joker)
    polarized.push({
      ...joker,
      percent: Math.round(jokerShare * 1000) / 10,
    });
  const drift =
    Math.round((100 - polarized.reduce((s, l) => s + l.percent, 0)) * 10) / 10;
  if (polarized[0])
    polarized[0].percent = Math.round((polarized[0].percent + drift) * 10) / 10;
  return polarized.sort((a, b) => b.percent - a.percent);
}
export function calculate(input: Input) {
  const { answers, priorities, photoHashHex, reroll = 0 } = input;
  const answered = answers.filter(Boolean).length;
  if (
    answers.length !== 10 ||
    answered < 3 ||
    answers.some((a) => a && (!Number.isInteger(a.o) || a.o < 0 || a.o > 3)) ||
    priorities.filter(Boolean).length > 3
  )
    throw Error(
      "Réponds à trois questions au minimum, avec trois priorités au maximum.",
    );
  const rng = randomFrom(
    (photoHashHex || "nophoto") + "|" + JSON.stringify(answers) + "|" + reroll,
  );
  const rows = rankedRows(input);
  if (photoHashHex)
    for (let k = 0; k < 2; k++)
      rows[Math.floor(rng() * rows.length)].affinity += (rng() * 2 - 1) * 0.015;
  for (const r of rows) r.affinity += (rng() - 0.5) * 1e-6;
  const max = Math.max(...rows.map((r) => r.affinity));
  const exp = rows.map((r) => Math.exp(12 * (r.affinity - max))),
    sum = exp.reduce((a, b) => a + b, 0);
  const ranked = rows
    .map((r, i) => ({ ...r, share: exp[i] / sum }))
    .sort((a, b) => b.share - a.share);
  const jokers = Object.entries(input.matrix.candidates).filter(
    ([, c]) => c.tier === "joker",
  );
  const joker = jokers[Math.floor(rng() * jokers.length)][0],
    fraction = 0.02 + rng() * 0.04;
  const lines = ranked.map((r) => ({
    id: r.id,
    percent: r.share * (1 - fraction) * 100,
    unranked: false,
    questions_in_common: r.details.length,
  }));
  lines.push({
    id: joker,
    percent: fraction * 100,
    unranked: true,
    questions_in_common: 0,
  });
  lines.sort((a, b) => b.percent - a.percent);
  const top = ranked[0],
    matches = [...top.details].sort(
      (a, b) => b.score * b.weight - a.score * a.weight,
    );
  const rounded = lines.map((l) => ({
    ...l,
    percent: Math.round(l.percent * 10) / 10,
  }));
  const display = polarize(rounded);
  return {
    winner: top.id,
    lines: display,
    matches,
    common: top.details.length,
  };
}
export type Result = ReturnType<typeof calculate>;
