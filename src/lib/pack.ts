import { fnv1a } from "./result/engine";
import oncle from "../../data/denonce-ton-oncle.json";

const remarks = [
  "Tu as fait recompter les parts de bûche. La dernière était déjà dans ton assiette.",
  "Tes papillotes contiennent toutes un amendement sur le placement à table.",
  "Tu as demandé un second tour de raclette. Pour une fois, la table est unanime.",
  "Quelqu’un a dit « passe le sel ». Tu as obtenu un droit de réponse.",
  "Tu annonces une trêve de Noël, puis tu ouvres le débat sur les cadeaux communs.",
  "Tu as réclamé un vote à bulletin secret pour choisir la prochaine chanson.",
];
export const reveillonId = "votomaton.pack.reveillon";
export function festiveRoast(key: string) {
  return remarks[fnv1a(key) % remarks.length];
}
export function notice(
  key: string,
  alias: string,
  percent: number,
  candidate: string,
  tribe: string,
  roast: string,
) {
  const values: Record<string, string> = {
    alias,
    pct: String(percent),
    cand: candidate,
    tribe,
    roast,
  };
  return oncle.card_templates[fnv1a(key) % oncle.card_templates.length].replace(
    /\{(\w+)\}/g,
    (_, field: string) => values[field] ?? "",
  );
}
