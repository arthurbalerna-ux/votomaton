export const consentVersion = "NEWSLETTER_CONSENT_V1";
const reasons = [
  "photo_sans_accord",
  "personnalite",
  "contenu_blessant",
  "autre",
];
export type Dependencies = {
  limit(action: string, address: string, max: number): Promise<boolean>;
  subscribe(email: string): Promise<void>;
  report(reason: string): Promise<void>;
  tribe(id: string, join: boolean): Promise<number>;
  token(action: "confirm" | "unsubscribe", raw: string): Promise<boolean>;
  metric(event: string): Promise<void>;
  directory(
    id: string,
    token: string,
    operation: "join" | "list" | "leave",
    offset: number,
  ): Promise<object | null>;
  tribes: readonly string[];
};
function html(content: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>La Gazette du dîner</title><body><main><h1>La Gazette du dîner</h1>${content}</main></body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy":
          "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
      },
    },
  );
}
async function body(req: Request): Promise<Record<string, unknown> | null> {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let bytes = 0,
    text = "";
  const decode = new TextDecoder();
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.length;
    if (bytes > 2048) {
      await reader.cancel();
      return null;
    }
    text += decode.decode(chunk.value, { stream: true });
  }
  try {
    const parsed: unknown = JSON.parse(text + decode.decode());
    return parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
export function handler(deps: Dependencies) {
  const json = (value: object, status = 200) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  return async (req: Request) => {
    const url = new URL(req.url);
    const action = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
    const address =
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    try {
      if (action === "confirm" || action === "unsubscribe") {
        const token = url.searchParams.get("token") ?? "";
        if (!/^[a-f0-9]{64}$/.test(token))
          return html("<p>Lien invalide.</p>", 400);
        if (req.method === "GET") {
          const label =
            action === "confirm"
              ? "Confirmer mon inscription"
              : "Me désinscrire";
          return html(`<form method="post"><button>${label}</button></form>`);
        }
        if (req.method !== "POST")
          return html("<p>Méthode indisponible.</p>", 405);
        if (!(await deps.limit(action, address, 60)))
          return html("<p>Réessaie plus tard.</p>", 429);
        const changed = await deps.token(action, token);
        if (action === "unsubscribe")
          return html("<p>Cette adresse ne recevra plus la Gazette.</p>");
        return changed
          ? html("<p>Inscription confirmée.</p>")
          : html("<p>Lien déjà utilisé ou expiré.</p>", 410);
      }
      if (
        !["newsletter", "report", "tribe", "usage", "directory"].includes(
          action,
        )
      )
        return json({ error: "unknown_route" }, 404);
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const input = await body(req);
      if (!input) return json({ error: "invalid_body" }, 400);
      if (action === "directory") {
        const { id, token, operation, offset } = input;
        if (
          typeof id !== "string" ||
          !deps.tribes.includes(id) ||
          typeof token !== "string" ||
          !/^[a-f0-9]{64}$/.test(token) ||
          (operation !== "join" &&
            operation !== "list" &&
            operation !== "leave") ||
          typeof offset !== "number" ||
          !Number.isSafeInteger(offset) ||
          offset < 0 ||
          offset > 2147483647 ||
          Object.keys(input).length !== 4
        )
          return json({ error: "invalid_directory" }, 400);
        if (!(await deps.limit(action, address, 90)))
          return json({ error: "rate_limit" }, 429);
        const page = await deps.directory(id, token, operation, offset);
        return page ? json(page) : json({ error: "membership_required" }, 403);
      }
      if (action === "usage") {
        const events = [
          "app_open",
          "onboarding_complete",
          "camera_shot",
          "questions_complete",
          "scan_start",
          "result_view",
          "reroll",
          "share_open",
          "share_complete",
          "challenge_open",
          "tribe_view",
          "quiz_start",
          "quiz_complete",
          "paywall_view",
          "purchase_success",
          "christmas_mode_result",
          "denounce_create",
          "duel_start",
          "duel_complete",
        ];
        if (
          typeof input.event !== "string" ||
          !events.includes(input.event) ||
          input.consent !== true ||
          Object.keys(input).length !== 2
        )
          return json({ error: "invalid_event" }, 400);
        if (!(await deps.limit(action, address, 240)))
          return json({ error: "rate_limit" }, 429);
        await deps.metric(input.event);
        return json({ ok: true });
      }
      if (action === "newsletter") {
        const email =
          typeof input.email === "string"
            ? input.email.trim().toLowerCase()
            : "";
        if (
          input.consent !== true ||
          input.version !== consentVersion ||
          email.length > 180 ||
          !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
          Object.keys(input).length !== 3
        )
          return json({ error: "invalid_consent" }, 400);
        if (!(await deps.limit(action, address, 5)))
          return json({ error: "rate_limit" }, 429);
        await deps.subscribe(email);
        return json({ ok: true }, 202);
      }
      if (action === "report") {
        if (
          typeof input.reason !== "string" ||
          !reasons.includes(input.reason) ||
          Object.keys(input).length !== 1
        )
          return json({ error: "invalid_reason" }, 400);
        if (!(await deps.limit(action, address, 10)))
          return json({ error: "rate_limit" }, 429);
        await deps.report(input.reason);
        return json({ ok: true }, 201);
      }
      if (
        typeof input.id !== "string" ||
        !deps.tribes.includes(input.id) ||
        typeof input.join !== "boolean" ||
        Object.keys(input).length !== 2
      )
        return json({ error: "invalid_tribe" }, 400);
      if (
        !(await deps.limit(
          input.join ? "join" : "count",
          address,
          input.join ? 20 : 120,
        ))
      )
        return json({ error: "rate_limit" }, 429);
      return json({ count: await deps.tribe(input.id, input.join) });
    } catch {
      return json({ error: "unavailable" }, 503);
    }
  };
}
