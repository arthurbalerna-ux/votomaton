import { test } from "node:test";
import assert from "node:assert/strict";
import {
  handler,
  consentVersion,
} from "../supabase/functions/votomaton-api/handler.ts";

const address = "https://local/functions/v1/votomaton-api/";
const raw = "f".repeat(64);
function setup(overrides = {}) {
  const events = [];
  const handle = handler({
    tribes: ["lo"],
    async limit() {
      return true;
    },
    async subscribe(email) {
      events.push(["subscribe", email]);
    },
    async report(reason) {
      events.push(["report", reason]);
    },
    async tribe(id, join) {
      events.push(["tribe", id, join]);
      return join ? 4 : 3;
    },
    async token(action, token) {
      events.push([action, token]);
      return token === raw;
    },
    ...overrides,
  });
  const send = (route, input, method = "POST") =>
    handle(
      new Request(address + route, {
        method,
        body: input === undefined ? undefined : JSON.stringify(input),
      }),
    );
  return { send, events };
}

test("newsletter : consentement, version et isolement des données", async () => {
  const { send, events } = setup();
  const valid = {
    email: "  EXEMPLE@domain.fr ",
    consent: true,
    version: consentVersion,
  };
  for (const data of [
    { ...valid, consent: false },
    { ...valid, version: "old" },
    { ...valid, tribe: "lo" },
  ])
    assert.equal((await send("newsletter", data)).status, 400);
  assert.deepEqual(events, []);
  assert.equal((await send("newsletter", valid)).status, 202);
  assert.deepEqual(events, [["subscribe", "exemple@domain.fr"]]);
});

test("signalement : seule la catégorie est acceptée", async () => {
  const { send, events } = setup();
  assert.equal(
    (await send("report", { reason: "photo_sans_accord", details: "private" }))
      .status,
    400,
  );
  assert.equal((await send("report", { reason: "private" })).status, 400);
  assert.equal(
    (await send("report", { reason: "photo_sans_accord" })).status,
    201,
  );
  assert.deepEqual(events, [["report", "photo_sans_accord"]]);
});

test("tribu : lecture et adhésion explicite", async () => {
  const { send, events } = setup();
  assert.equal(
    (await send("tribe", { id: "unknown", join: true })).status,
    400,
  );
  assert.equal((await send("tribe", { id: "lo" })).status, 400);
  assert.deepEqual(
    await (await send("tribe", { id: "lo", join: false })).json(),
    { count: 3 },
  );
  assert.deepEqual(
    await (await send("tribe", { id: "lo", join: true })).json(),
    { count: 4 },
  );
  assert.deepEqual(events, [
    ["tribe", "lo", false],
    ["tribe", "lo", true],
  ]);
});

test("un préchargement du lien ne confirme ni ne désinscrit", async () => {
  const { send, events } = setup();
  for (const action of ["confirm", "unsubscribe"]) {
    const url = action + "?token=" + raw;
    assert.equal((await send(url, undefined, "GET")).status, 200);
    assert.equal((await send(url, undefined, "POST")).status, 200);
  }
  assert.equal((await send("confirm?token=" + "a".repeat(64))).status, 410);
  assert.equal((await send("confirm?token=invalid")).status, 400);
  assert.deepEqual(events, [
    ["confirm", raw],
    ["unsubscribe", raw],
    ["confirm", "a".repeat(64)],
  ]);
});

test("limite de débit, taille et erreur interne", async () => {
  const blocked = setup({
    async limit() {
      return false;
    },
  });
  assert.equal((await blocked.send("report", { reason: "autre" })).status, 429);
  assert.equal(
    (await blocked.send("report", { reason: "a".repeat(4096) })).status,
    400,
  );
  assert.deepEqual(blocked.events, []);
  const broken = setup({
    async report() {
      throw new Error("sensitive database error");
    },
  });
  const response = await broken.send("report", { reason: "autre" });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "unavailable" });
});

test("mesure facultative : refuser sans accord et interdire toute propriété personnelle", async () => {
  const names = [];
  const { send } = setup({
    async metric(event) {
      names.push(event);
    },
  });
  for (const input of [
    { event: "scan_start", consent: false },
    { event: "scan_start", consent: true, alias: "Bob" },
    { event: "lo", consent: true },
  ])
    assert.equal((await send("usage", input)).status, 400);
  assert.equal(
    (await send("usage", { event: "scan_start", consent: true })).status,
    200,
  );
  assert.deepEqual(names, ["scan_start"]);
});

test("annuaire : adhésion, accès réservé, pagination et retrait", async () => {
  let joined = false;
  const { send } = setup({
    async directory(id, token, operation, offset) {
      if (operation === "leave") {
        joined = false;
        return { ok: true };
      }
      if (operation === "join") joined = true;
      return joined
        ? { count: 2, me: "abc", members: offset ? [] : ["def"] }
        : null;
    },
  });
  const input = { id: "lo", operation: "list", token: raw, offset: 0 };
  assert.equal((await send("directory", input)).status, 403);
  for (const invalid of [
    { id: "other" },
    { token: "bad" },
    { offset: -1 },
    { photo: "x" },
    { operation: "write" },
  ])
    assert.equal(
      (await send("directory", { ...input, ...invalid })).status,
      400,
    );
  const post = async (patch) =>
    (await send("directory", { ...input, ...patch })).json();
  assert.equal((await post({ operation: "join" })).count, 2);
  assert.deepEqual((await post({})).members, ["def"]);
  assert.deepEqual((await post({ offset: 20 })).members, []);
  await post({ operation: "leave" });
  assert.equal((await send("directory", input)).status, 403);
});
