import fs from "node:fs";
import { execFileSync } from "node:child_process";
const all = JSON.parse(fs.readFileSync("data/photos.json")).candidates;
fs.mkdirSync("assets/heads", { recursive: true });
const entries = [],
  missing = [];
for (const [id, p] of Object.entries(all)) {
  if (!p.has_photo || (process.argv.includes("--release") && p.conditional))
    continue;
  const target = "assets/heads/" + id + ".jpg";
  if (process.argv.includes("--fetch") && !fs.existsSync(target)) {
    try {
      const url = new URL(p.download_url);
      if (
        url.protocol !== "https:" ||
        ![
          "upload.wikimedia.org",
          "thumb.wikimedia.org",
          "citoyen2027.fr",
          "assets.nicematin.com",
        ].includes(url.hostname)
      )
        throw Error("URL");
      execFileSync("curl", [
        "--fail",
        "--silent",
        "--show-error",
        "--location",
        "--max-time",
        "20",
        "--retry",
        "1",
        "-A",
        "Votomaton/3.0 Wikimedia Commons attribution in-app",
        url.href,
        "-o",
        target + ".download",
      ]);
      execFileSync(
        "sips",
        [
          "-s",
          "format",
          "jpeg",
          "-Z",
          "640",
          target + ".download",
          "--out",
          target + ".tmp",
        ],
        { stdio: "ignore" },
      );
      fs.renameSync(target + ".tmp", target);
    } catch {
      console.error("Portrait indisponible :", id);
    } finally {
      fs.rmSync(target + ".download", { force: true });
      fs.rmSync(target + ".tmp", { force: true });
    }
  }
  const file = fs.existsSync(target) ? fs.readFileSync(target) : null;
  if (file?.[0] === 255 && file[1] === 216)
    entries.push(JSON.stringify(id) + ': require("../../' + target + '")');
  else missing.push(id);
}
fs.writeFileSync(
  "src/v3/head-assets.ts",
  "export const heads: Record<string,number> = {\n" +
    entries.join(",\n") +
    "\n};\n",
);
console.log(
  entries.length +
    " portraits embarqués / " +
    (entries.length + missing.length),
);
if (process.argv.includes("--strict") && missing.length) {
  console.error(missing.join(", "));
  process.exitCode = 1;
}
