const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const backendEnabled = !!anon && !!url && /^https:\/\/[^/]+$/.test(url);

async function call<T>(action: string, data: object): Promise<T> {
  if (!backendEnabled) throw new Error("Service indisponible.");
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 15000);
  try {
    const response = await fetch(
      url + "/functions/v1/votomaton-api/" + action,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${anon}`,
        },
        body: JSON.stringify(data),
        signal: abort.signal,
      },
    );
    if (response.status === 429)
      throw new Error("Trop de demandes. Réessaie plus tard.");
    if (response.status === 403)
      throw Object.assign(new Error("Accès réservé aux membres du clan."), {
        status: 403,
      });
    if (!response.ok)
      throw new Error("Le service est momentanément indisponible.");
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}
export type DirectoryPage = { me: string; count: number; members: string[] };
export const backend = {
  directory: (
    id: string,
    token: string,
    operation: "join" | "list",
    offset = 0,
  ) => call<DirectoryPage>("directory", { id, token, operation, offset }),
  leaveDirectory: (id: string, token: string) =>
    call("directory", { id, token, operation: "leave", offset: 0 }),
  metric: (event: string) => call("usage", { event, consent: true }),
  subscribe: (email: string, consent: boolean) =>
    call("newsletter", { email, consent, version: "NEWSLETTER_CONSENT_V1" }),
  report: (reason: string) => call("report", { reason }),
  tribe: (id: string, join = false) =>
    call<{ count: number }>("tribe", { id, join }),
};
