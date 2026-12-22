import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { backend, backendEnabled } from "../src/lib/backend.ts";
assert(backendEnabled, "Backend indisponible");
const [a, b] = Array.from({ length: 2 }, () => randomBytes(32).toString("hex"));
const list = (token) => backend.directory("lo", token, "list");
const join = (token, id = "lo") => backend.directory(id, token, "join");
const leave = (token) => backend.leaveDirectory("lo", token);
try {
  const first = await join(a);
  assert.match(first.me, /^[0-9a-f]{16}$/);
  assert.equal((await join(a)).count, first.count);
  const second = await join(b);
  assert.equal(second.count, first.count + 1);
  assert.ok(second.members.includes(first.me));
  assert.ok((await list(a)).members.includes(second.me));
  await join(b, "rp");
  assert.equal((await list(a)).count, first.count);
  await assert.rejects(list(b), { status: 403 });
  await leave(a);
  await assert.rejects(list(a), { status: 403 });
  console.log(
    "Adhésion, pseudos, compteurs, changement, sortie et accès restreint validés.",
  );
} finally {
  await Promise.all([leave(a), leave(b)]);
}
