import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  grade,
  xp,
  pack,
  schema,
  lessons,
  day,
  daily,
  streak,
  unlocked,
  answer,
} from "./index.ts";
import { verify, community } from "./packs.ts";
import data from "../../content/python.json" with { type: "json" };
const p = pack.parse(data);
test("first mastery and due dates are idempotent", () => {
  const s = fresh(),
    l = lessons(p)[0],
    d = new Date(2026, 2, 28, 23, 59);
  assert.equal(unlocked(s, lessons(p)[1], p), false);
  for (const x of l.exercises) {
    grade(s, x.id, true, d);
    grade(s, x.id, true, d);
  }
  assert.equal(xp(s, p), 65);
  assert.ok(unlocked(s, lessons(p)[1], p));
  const id = l.exercises[0].id,
    r = s.results[id];
  assert.equal(r.due, "2026-03-29");
  for (const n of [3, 7, 14, 30, 30]) {
    const now: Date = new Date(r.due + "T00:01");
    grade(s, id, true, now);
    grade(s, id, true, now);
    assert.equal(r.due, day(now, n));
  }
  assert.equal(xp(s, p), 90);
  const now: Date = new Date(r.due + "T12:00");
  grade(s, id, false, now);
  assert.equal(r.stage, 0);
  assert.equal(r.due, day(now, 1));
  grade(s, lessons(p)[4].exercises[0].id, true, d);
  assert.equal(xp(s, p), 150);
  assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(s))), s);
});
test("civil midnight and clocks", () => {
  for (const tz of ["Europe/Paris", "America/New_York", "Pacific/Auckland"]) {
    const prev = process.env.TZ;
    process.env.TZ = tz;
    const s = fresh();
    for (const day of [28, 29, 30])
      grade(s, "one", true, new Date(2026, 2, day, 0, 1));
    assert.equal(streak(s, new Date(2026, 2, 31)), 3);
    assert.equal(streak(s, new Date(2026, 3, 1)), 0);
    assert.equal(day(new Date(2026, 9, 25, 23, 59), 1), "2026-10-26");
    if (prev) process.env.TZ = prev;
    else delete process.env.TZ;
  }
});
test("strict import and references", () => {
  assert.throws(() => schema.parse({ ...fresh(), goal: 3 }));
  assert.throws(() => schema.parse({ ...fresh(), format: 2 }));
  assert.throws(() =>
    schema.parse({ ...fresh(), draft: { constructor: "x" } }),
  );
  const q = structuredClone(p);
  lessons(q)[0].requires = [lessons(q)[1].id];
  assert.throws(() => pack.parse(q));
  assert.throws(() =>
    pack.parse({ ...p, modules: [...p.modules, p.modules[0]] }),
  );
  assert.throws(() => pack.parse({ ...p, format: 0 }));
  assert.throws(() => community(p));
  assert.ok(
    lessons(community({ ...p, id: "sample" }))[0].id.startsWith(
      "local-sample-",
    ),
  );
  const x = lessons(p)[1].exercises[0];
  assert.ok(answer(x, "3,0"));
  assert.ok(!answer(x, "0"));
});
test("verified release, rollback and tamper rejection", async () => {
  const { privateKey, publicKey } = (await crypto.subtle.generateKey(
    "Ed25519",
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const key = Buffer.from(
    await crypto.subtle.exportKey("raw", publicKey),
  ).toString("base64");
  const payload = JSON.stringify({
    engine: 1,
    course: { ...p, version: "1.1.0" },
  });
  const signature = Buffer.from(
    await crypto.subtle.sign(
      "Ed25519",
      privateKey,
      new TextEncoder().encode(payload),
    ),
  ).toString("base64");
  const official = await verify({ payload, signature }, key, p);
  assert.equal(official.version, "1.1.0");
  await assert.rejects(verify({ payload: payload + " ", signature }, key, p));
  await assert.rejects(verify({ payload, signature }, key, official));
  const s = schema.parse({ ...fresh(), official, previous: p });
  s.official = s.previous;
  assert.deepEqual(s.official, p);
});

test("challenge stays stable when a lesson unlocks today", () => {
  const s = fresh(),
    l = lessons(p)[0],
    d = new Date(2026, 1, 1);
  for (const x of l.exercises) grade(s, x.id, true, d);
  assert.equal(daily(s, p, day(d)).id, l.id);
  assert.equal(daily(s, p, day(d, 2)).id, lessons(p)[1].id);
});
