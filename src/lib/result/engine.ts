// Référence de l'algorithme de résultat (JS pur, déterministe). Codex : porter en TypeScript dans src/lib/result/.
// Aucune analyse du visage. Entrées : empreinte de la photo (hash), réponses aux questions absurdes, compteur de relance.
export type Answer = { questionId: string; choiceId: string };
export type Candidate = {
  id: string;
  active_for_scoring: boolean;
  family: string;
  tribe_id: string;
};
export type Input = {
  photoHash: string;
  answers: Answer[];
  reroll?: number;
  candidates: Candidate[];
  balanceMode?: "family" | "candidate";
};

export const FAMILIES = [
  "extreme_gauche",
  "gauche",
  "centre",
  "droite",
  "extreme_droite",
  "ovni",
];

// --- PRNG déterministe (sfc32) amorcé par 128 bits du hash hexadécimal ---
export function prngFromHex(hex: string) {
  const h = hex.padEnd(32, "0");
  let a = parseInt(h.slice(0, 8), 16) >>> 0,
    b = parseInt(h.slice(8, 16), 16) >>> 0,
    c = parseInt(h.slice(16, 24), 16) >>> 0,
    d = parseInt(h.slice(24, 32), 16) >>> 0;
  const next = () => {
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
  for (let i = 0; i < 15; i++) next();
  return next;
}

// Mélange stable (FNV-1a 32 bits) pour faire entrer les réponses dans la graine. Sans aucune sémantique politique.
export function fnv1a(str: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function mixSeed(
  photoHashHex: string,
  answers: Answer[],
  reroll: number,
) {
  const salt =
    (answers || []).map((a) => a.questionId + ":" + a.choiceId).join("|") +
    "#" +
    reroll;
  const m = fnv1a(salt).toString(16).padStart(8, "0");
  const m2 = fnv1a(salt + "/b")
    .toString(16)
    .padStart(8, "0");
  // XOR des 64 premiers bits du hash avec le sel, les 64 suivants avec le sel B
  const x = (s: string, t: string) => (parseInt(s, 16) ^ parseInt(t, 16)) >>> 0;
  const p = photoHashHex.padEnd(64, "0");
  return [
    x(p.slice(0, 8), m),
    x(p.slice(8, 16), m2),
    x(p.slice(16, 24), m),
    x(p.slice(24, 32), m2),
  ]
    .map((n) => n.toString(16).padStart(8, "0"))
    .join("");
}

function pickFrom<T>(rand: () => number, arr: T[]) {
  return arr[Math.floor(rand() * arr.length)];
}

// Répartition en % entiers qui somme à 100 (plus fort reste), minimum 1 % par ligne.
function toPercents(weights: number[]) {
  const total = weights.reduce((s, w) => s + w, 0);
  const raw = weights.map((w) => (w / total) * 100);
  const base = raw.map((r) => Math.max(1, Math.floor(r)));
  let diff = 100 - base.reduce((s, v) => s + v, 0);
  const order = raw
    .map((r, i) => ({ i, f: r - Math.floor(r) }))
    .sort((x, y) => y.f - x.f);
  let k = 0;
  while (diff !== 0) {
    const idx =
      diff > 0
        ? order[k % order.length].i
        : order[order.length - 1 - (k % order.length)].i;
    if (diff > 0) {
      base[idx]++;
      diff--;
    } else if (base[idx] > 1) {
      base[idx]--;
      diff++;
    }
    k++;
  }
  return base;
}

/**
 * @param {{photoHash:string, answers:{questionId:string,choiceId:string}[], reroll:number, candidates:any[]}} input
 * candidates : liste des entrées actives (active_for_scoring) de candidats.json + tribu générique.
 * Règle de neutralité : PAR DÉFAUT, équilibre PAR CANDIDAT (mode "candidate") : le 1er résultat et les suivants
 * sont tirés uniformément parmi tous les candidats actifs, donc aucun candidat ni parti n'est favorisé.
 * Mode "family" (optionnel) : famille uniforme puis candidat uniforme dans la famille.
 * Les sondages réels ne sont JAMAIS utilisés (pour ne pas ressembler à un sondage).
 */
export function generateResult({
  photoHash,
  answers,
  reroll = 0,
  candidates,
  balanceMode = "candidate",
}: Input) {
  const rand = prngFromHex(mixSeed(photoHash, answers, reroll));
  const active = candidates.filter((c) => c.active_for_scoring);
  const byFamily = Object.fromEntries(
    FAMILIES.map((f) => [f, active.filter((c) => c.family === f)]),
  );
  const families = FAMILIES.filter((f) => byFamily[f].length > 0);

  // 1) Le grand gagnant
  if (active.length < 5 || active.some((c) => !FAMILIES.includes(c.family)))
    throw Error("Liste incomplète");
  let top: Candidate;
  if (balanceMode === "family") {
    const topFamily = pickFrom(rand, families); // famille uniforme, puis candidat uniforme dans la famille
    top = pickFrom(rand, byFamily[topFamily]);
  } else {
    top = pickFrom(rand, active); // défaut : candidat uniforme
  }

  // 2) Nombre de lignes : 3 à 5 (avec le premier)
  const nLines = 3 + Math.floor(rand() * 3);
  const chosen = [top];
  while (chosen.length < nLines) {
    let cand;
    if (balanceMode === "family") {
      const f = pickFrom(rand, families); // les suivants : famille uniforme aussi (chaos assumé)
      cand = pickFrom(rand, byFamily[f]);
    } else {
      cand = pickFrom(rand, active); // défaut : candidat uniforme
    }
    if (!chosen.includes(cand)) chosen.push(cand);
  }

  // 3) Poids : le premier entre 38 % et 78 %, les autres en décroissance aléatoire
  const topShare = 38 + Math.floor(rand() * 41);
  const rest = chosen.slice(1).map(() => 0.2 + rand());
  const restSum = rest.reduce((s, v) => s + v, 0);
  const weights = [
    topShare,
    ...rest.map((r) => (r / restSum) * (100 - topShare)),
  ];
  const pcts = toPercents(weights);
  const lines = chosen
    .map((c, i) => ({ candidateId: c.id, percent: pcts[i] }))
    .sort((a, b) => b.percent - a.percent);

  // 4) Indices de "dosage" fun (non politiques) pour l'écran de résultat
  const meters = {
    mauvaiseFoi: Math.floor(rand() * 101),
    talentPourLaDispute: Math.floor(rand() * 101),
    enviePourLeFromage: Math.floor(rand() * 101),
  };
  const topCand = active.find((c) => c.id === lines[0].candidateId)!;
  return {
    version: 1,
    lines,
    tribeId: topCand.tribe_id,
    family: topCand.family,
    meters,
  };
}
