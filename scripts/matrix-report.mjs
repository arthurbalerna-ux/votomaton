import fs from "node:fs";
const m = JSON.parse(fs.readFileSync("data/quiz-matrix.json")),
  q = JSON.parse(fs.readFileSync("data/quiz-10.json")).questions;
const rows = Object.values(m.candidates).flatMap((c) =>
  c.cells
    .filter((s) => s.needs_verification)
    .map(
      (s) =>
        "| " +
        [
          c.name,
          q[s.q - 1].label,
          s.confidence,
          s.source_url || "Source à renseigner",
        ].join(" | ") +
        " |",
    ),
);
fs.writeFileSync(
  "docs/MATRICE-A-RELIRE.md",
  "# Relecture de la matrice\n\n" +
    rows.length +
    " cellules signalées dans les données du brief.\n\n| Candidat | Thème | Confiance | Source |\n|---|---|---|---|\n" +
    rows.join("\n") +
    "\n",
);
console.log(rows.length + " cellules à relire.");
