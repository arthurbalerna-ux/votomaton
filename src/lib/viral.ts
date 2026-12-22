import { shop } from "./monetization/index.ts";
import type { Profile } from "../profile";

export const roastProductId = "votomaton.roast.sansfiltre";
export const roastPrice = "1,99 €";

export function bonusUnlocked(p: Profile) {
  return (
    p.bonus ||
    p.shares > 0 ||
    p.invites > 0 ||
    shop.hasEntitlement("bonus") ||
    shop.owned.has(roastProductId)
  );
}

export function compatibility(
  mine: { id: string; percent: number }[],
  theirs: { id: string; percent: number }[],
) {
  const map = new Map(theirs.map((l) => [l.id, l.percent]));
  const ids = new Set([...mine.map((l) => l.id), ...theirs.map((l) => l.id)]);
  let overlap = 0;
  for (const id of ids) {
    const a = mine.find((l) => l.id === id)?.percent ?? 0;
    const b = map.get(id) ?? 0;
    overlap += Math.min(a, b);
  }
  const sameTop = mine[0]?.id && mine[0].id === theirs[0]?.id;
  return {
    score: Math.max(0, Math.min(100, Math.round(overlap))),
    sameTop: !!sameTop,
  };
}

export function compareRoast(score: number, sameTop: boolean) {
  if (sameTop && score >= 70)
    return "Même n° 1. Vous pouvez encore dîner ensemble. Pour l’instant.";
  if (sameTop)
    return "Même tête d’affiche, pas le même film. Le fromage va trancher.";
  if (score >= 55)
    return "Compatibles au salon. Explosifs dès que quelqu’un dit « Europe ».";
  if (score >= 35)
    return "Vous partagez le pain. Pas le bulletin. Ça promet pour Noël.";
  return "Deux clans, une table. Préparez un droit de réponse et un digestif.";
}
