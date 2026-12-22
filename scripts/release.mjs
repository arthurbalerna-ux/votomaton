import { execFileSync } from "node:child_process";
const production = process.env.EAS_BUILD_PROFILE === "production";
if (production) {
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
  const claims = JSON.parse(
    Buffer.from(key.split(".")[1] || "e30", "base64url").toString(),
  );
  if (claims.role !== "anon" || claims.ref !== "rmzldesagbottoerjhwx")
    throw Error("Clé publique anon de Votomaton requise");
  const https = /^https:\/\/[^\s/]+/;
  for (const key of ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_PRIVACY_URL"]) {
    if (!https.test(process.env[key] || ""))
      throw Error("Configuration manquante : " + key);
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      process.env.EXPO_PUBLIC_CONTACT_EMAIL || "",
    )
  )
    throw Error("Adresse de support manquante");
}
execFileSync(process.execPath, ["scripts/heads.mjs", "--release", "--strict"], {
  stdio: "inherit",
});
