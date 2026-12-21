import { pack, lessons, answer } from "../packages/core/index.ts";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const p = pack.parse(JSON.parse(readFileSync("content/python.json", "utf8")));
assert.equal(p.modules.length, 10);
for (const m of p.modules) {
  assert.ok(
    m.lessons.filter((l) => !l.project && l.exercises.length >= 4).length >= 4,
  );
  assert.ok(m.lessons.at(-1)?.project);
  for (const x of m.lessons.flatMap((l) => l.exercises)) {
    assert.ok(answer(x, x.solution) && !answer(x, "__WRONG__"));
  }
}
const example = {
  ...p,
  id: "community",
  modules: [{ ...p.modules[0], lessons: p.modules[0].lessons.slice(0, 1) }],
};
if (process.argv.includes("--example"))
  writeFileSync("content/community.json", JSON.stringify(example, null, 2));
pack.parse(JSON.parse(readFileSync("content/community.json", "utf8")));
console.log(
  lessons(p).length,
  "steps",
  lessons(p).flatMap((l) => l.exercises).length,
  "activities",
);
