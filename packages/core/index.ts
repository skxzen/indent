import { z } from "zod";
const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,62}$/)
  .refine((x) => !Object.hasOwn(Object.prototype, x));
const str = z.string().max(16384);
const text = z.strictObject({ fr: str.min(1), en: str.min(1) });
const exercise = z.strictObject({
  id,
  type: z.enum(["single", "multi", "order", "gap", "bug", "predict", "code"]),
  prompt: text,
  difficulty: z.literal([1, 2, 3]),
  objective: text,
  starter: str,
  solution: str.min(1),
  options: z.array(text).max(32),
  hints: z.array(text).min(2),
  explanation: text,
  tests: z
    .array(z.strictObject({ input: z.array(str).max(64), out: str }))
    .max(12),
});
const lesson = z.strictObject({
  id,
  title: text,
  intro: text,
  example: str.min(1),
  requires: z.array(id),
  project: z.boolean(),
  exercises: z.array(exercise).min(1).max(50),
});
export const pack = z
  .strictObject({
    format: z.literal(1),
    version: z.string().regex(/^\d{1,5}\.\d{1,5}\.\d{1,5}$/),
    id,
    languages: z.tuple([z.literal("fr"), z.literal("en")]),
    modules: z
      .array(
        z.strictObject({ id, title: text, lessons: z.array(lesson).min(1) }),
      )
      .min(1),
  })
  .refine((p) => {
    const seen = new Set<string>(),
      prior = new Set<string>();
    function unique(key: string) {
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }
    return p.modules.every(
      (m) =>
        unique(m.id) &&
        m.lessons.every((l) => {
          if (!unique(l.id) || l.requires.some((r) => !prior.has(r)))
            return false;
          prior.add(l.id);
          return l.exercises.every((x) => {
            if (
              !unique(x.id) ||
              x.tests.some(
                (t) =>
                  t.input.some((line) => line.length > 1024) ||
                  t.input.join("\n").length > 16384 ||
                  t.out.length > 8000,
              )
            )
              return false;
            if (["single", "multi", "order"].includes(x.type)) {
              const keys = x.solution.split(",");
              return (
                x.options.length >= 2 &&
                keys.every(
                  (k) => String(+k) === k && x.options[+k] !== undefined,
                ) &&
                new Set(keys).size === keys.length &&
                (x.type !== "single" || keys.length === 1) &&
                (x.type !== "order" || keys.length === x.options.length)
              );
            }
            return (
              x.type === "predict" ||
              (x.tests.length > 0 &&
                (x.type !== "gap" || x.starter.includes("___")))
            );
          });
        }),
    );
  }, "IDs, prerequisites, answers or fixtures invalid");
export type Pack = z.infer<typeof pack>;
export type Lesson = z.infer<typeof lesson>;
export type Exercise = z.infer<typeof exercise>;
export function day(d = new Date(), offset = 0) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + offset))
    .toISOString()
    .slice(0, 10);
}
const nat = z.int().nonnegative();
const record = z.strictObject({
  tries: nat,
  wins: nat,
  first: z.iso.date().optional(),
  stage: nat.max(4),
  due: z.iso.date(),
  failed: z.boolean(),
  reviews: z.array(z.iso.date()).refine((a) => a.length === new Set(a).size),
});
export const schema = z
  .strictObject({
    format: z.literal(1),
    lang: z.enum(["fr", "en"]),
    goal: z.literal([5, 10, 15, 20]),
    light: z.boolean(),
    quiet: z.boolean(),
    started: z.boolean(),
    active: id.optional(),
    cursor: z.record(id, nat),
    draft: z.record(id, str),
    results: z.record(id, record),
    days: z.record(z.iso.date(), nat),
    seconds: z.record(z.iso.date(), nat),
    play: str,
    stdin: str,
    custom: pack.optional(),
    official: pack.optional(),
    previous: pack.optional(),
    community: z.boolean(),
  })
  .refine(
    (s) =>
      (!s.community || !!s.custom) &&
      Object.values(s.results).every(
        (r) => r.wins <= r.tries && r.reviews.length <= r.wins,
      ),
  );
export type State = z.infer<typeof schema>;
export const fresh = (): State => ({
  format: 1,
  lang: "fr",
  goal: 10,
  light: false,
  quiet: false,
  started: false,
  cursor: {},
  draft: {},
  results: {},
  days: {},
  seconds: {},
  play: "print('Hello, Python!')",
  stdin: "",
  community: false,
});
export const finished = (s: State, l: Lesson) =>
  l.exercises.every((x) => s.results[x.id]?.wins);
export const lessons = (p: Pack) => p.modules.flatMap((m) => m.lessons);
export const unlocked = (s: State, l: Lesson, p: Pack) =>
  l.requires.every((k) => lessons(p).some((a) => a.id === k && finished(s, a)));
export function grade(s: State, key: string, ok: boolean, d = new Date()) {
  const today = day(d),
    r = (s.results[key] ??= {
      tries: 0,
      wins: 0,
      stage: 0,
      due: today,
      failed: false,
      reviews: [],
    });
  r.tries++;
  r.failed = !ok;
  if (!ok) {
    r.stage = 0;
    r.due = day(d, 1);
    return;
  }
  s.days[today] = (s.days[today] || 0) + 1;
  if (r.wins++ === 0) {
    r.first = today;
    r.due = day(d, 1);
  } else if (r.due <= today && !r.reviews.includes(today)) {
    r.reviews.push(today);
    r.stage = Math.min(4, r.stage + 1);
    r.due = day(d, [1, 3, 7, 14, 30][r.stage]);
  }
}
export function xp(s: State, p: Pack) {
  return lessons(p).reduce(
    (a, l) =>
      a +
      (finished(s, l) ? (l.project ? 50 : 25) : 0) +
      l.exercises.reduce((n, x) => {
        const r = s.results[x.id];
        return n + (r?.wins ? 10 + 5 * r.reviews.length : 0);
      }, 0),
    0,
  );
}
export function streak(s: State, d = new Date()) {
  let n = 0;
  const skip = s.days[day(d)] ? 0 : 1;
  while (s.days[day(d, -n - skip)]) n++;
  return n;
}
export function initial(x: Exercise) {
  return x.type === "order"
    ? x.options.map((_, i) => i).join(",")
    : ["gap", "bug", "code"].includes(x.type)
      ? x.starter
      : "";
}
export function answer(x: Exercise, v: string) {
  const sorted = (a: string) => a.split(",").sort().join(",");
  return x.type === "multi"
    ? sorted(v) === sorted(x.solution)
    : v.trim() === x.solution.trim();
}

export function daily(s: State, p: Pack, today = day()) {
  const all = lessons(p);
  // Freeze eligibility at local midnight so a completed challenge stays visible.
  const pool = all.filter((l) =>
    l.requires.every((k) =>
      all
        .find((a) => a.id === k)
        ?.exercises.every((x) => {
          const r = s.results[x.id];
          return r?.wins && (!r.first || r.first < today);
        }),
    ),
  );
  return pool[Number(today.replaceAll("-", "")) % pool.length];
}
