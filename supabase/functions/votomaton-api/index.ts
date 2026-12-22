import { handler, consentVersion } from "./handler.ts";
import tribes from "./tribes.json" with { type: "json" };

const env = (key: string) => {
  const value = Deno.env.get(key);
  if (!value) throw new Error("Missing configuration");
  return value;
};
const base = env("SUPABASE_URL").replace(/\/$/, "");
const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");
async function db(path: string, method = "GET", data?: object) {
  const response = await fetch(base + "/rest/v1/" + path, {
    method,
    headers: {
      apikey: serviceRole,
      Authorization: "Bearer " + serviceRole,
      "Content-Type": "application/json",
      Prefer: path.startsWith("clan_directory?on_conflict")
        ? "resolution=merge-duplicates,return=representation"
        : "return=representation",
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Database unavailable");
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const hash = async (value: string) =>
  hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function mail(email: string, confirm: string, unsubscribe: string) {
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env("RESEND_API_KEY"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env("NEWSLETTER_FROM"),
      to: [email],
      subject: "Confirme ton inscription à la Gazette du dîner",
      text: `Confirme ton inscription à la Gazette du dîner (1 mail par semaine) :\n${confirm}\n\nDésinscription :\n${unsubscribe}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error("Mail provider unavailable");
}
// Isolate rate-limit hashes from the database credential, even without a custom salt.
const encoder = new TextEncoder();
const rateKey = crypto.subtle.importKey(
  "raw",
  encoder.encode(Deno.env.get("VOTOMATON_RATE_SECRET") || serviceRole),
  { name: "HMAC", hash: "SHA-256" },
  false,
  ["sign"],
);
Deno.serve(
  handler({
    tribes,
    async limit(action, address, max) {
      const bucket = hex(new Uint8Array(await crypto.subtle.sign(
        "HMAC", await rateKey, encoder.encode(JSON.stringify(["votomaton-rate-v1", action, address])),
      )));
      if (
        (await db("rpc/votomaton_limit", "POST", {
          p_bucket: bucket,
          p_limit: max,
        })) !== true
      )
        return false;
      const global =
        action === "newsletter" ? 100 : action === "report" ? 200 : 3000;
      return (
        (await db("rpc/votomaton_limit", "POST", {
          p_bucket: "global:" + action,
          p_limit: global,
        })) === true
      );
    },
    async subscribe(email) {
      const publicOrigin = new URL(env("VOTOMATON_MAIL_ORIGIN"));
      if (
        publicOrigin.protocol !== "https:" ||
        publicOrigin.hostname.endsWith(".supabase.co") ||
        publicOrigin.pathname !== "/" ||
        publicOrigin.username ||
        publicOrigin.password ||
        publicOrigin.search ||
        publicOrigin.hash
      )
        throw new Error("Custom HTTPS domain required");
      const confirmation = random(),
        nonce = random();
      const unsubscribe = await hash(
        env("VOTOMATON_UNSUBSCRIBE_SECRET") + "\n" + nonce,
      );
      const confirmationHash = await hash(confirmation);
      const trace = "newsletter_optins?email=eq." + encodeURIComponent(email);
      const inserted = await db("rpc/votomaton_begin_optin", "POST", {
        p_email: email,
        p_version: consentVersion,
        p_confirm: confirmationHash,
        p_unsubscribe: await hash(unsubscribe),
        p_nonce: nonce,
      });
      if (!inserted) return;
      try {
        const endpoint = publicOrigin.origin + "/functions/v1/votomaton-api/";
        await mail(
          email,
          endpoint + "confirm?token=" + confirmation,
          endpoint + "unsubscribe?token=" + unsubscribe,
        );
      } catch (error) {
        await db(trace + "&confirmation_hash=eq." + confirmationHash, "DELETE");
        throw error;
      }
    },
    async metric(event) {
      await db("rpc/votomaton_count_event", "POST", { p_event: event });
    },
    async report(reason) {
      await db("reports", "POST", { reason });
    },
    async directory(id, token, operation, offset) {
      const owner = await hash("directory:" + token);
      if (operation === "leave") {
        await db("clan_directory?owner_hash=eq." + owner, "DELETE");
        return { ok: true };
      }
      const nickname = await hash("nickname:" + id + ":" + token);
      if (operation === "join") {
        await db("clan_directory?on_conflict=owner_hash", "POST", {
          owner_hash: owner,
          tribe_id: id,
          nickname_key: nickname.slice(0, 16),
        });
      }
      const page = await db("rpc/clan_page", "POST", {
        p_owner: owner,
        p_tribe: id,
        p_offset: offset,
      });
      return page ? { ...page, me: nickname.slice(0, 16) } : null;
    },
    async tribe(id, join) {
      if (join)
        return Number(await db("rpc/votomaton_join", "POST", { p_tribe: id }));
      const rows = await db(
        "tribe_counters?select=count&tribe_id=eq." + encodeURIComponent(id),
      );
      return Number(rows[0]?.count ?? 0);
    },
    async token(action, raw) {
      const token = await hash(raw);
      if (action === "unsubscribe") {
        const rows = await db(
          "newsletter_optins?unsubscribe_hash=eq." + token,
          "DELETE",
        );
        return rows.length > 0;
      }
      const since = new Date(Date.now() - 86400000).toISOString();
      const rows = await db(
        "newsletter_optins?confirmation_hash=eq." +
          token +
          "&confirmed_at=is.null&consented_at=gte." +
          encodeURIComponent(since),
        "PATCH",
        {
          confirmed_at: new Date().toISOString(),
          confirmation_hash: null,
        },
      );
      return rows.length > 0;
    },
  }),
);
