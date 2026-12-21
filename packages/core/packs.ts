import { pack, type Pack, lessons } from "./index.ts";
import { z } from "zod";
const bytes = (s: string) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
export async function verify(value: unknown, key: string, current: Pack) {
  const { signature, payload } = z
    .strictObject({ signature: z.string(), payload: z.string().max(2000000) })
    .parse(value);
  const publicKey = await crypto.subtle.importKey(
    "raw",
    bytes(key),
    "Ed25519",
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "Ed25519",
      publicKey,
      bytes(signature),
      new TextEncoder().encode(payload),
    ))
  )
    throw Error("Signature");
  const { engine, course } = z
    .strictObject({ engine: z.literal(1), course: pack })
    .parse(JSON.parse(payload));
  if (
    !engine ||
    course.id !== current.id ||
    course.version.localeCompare(current.version, "en", { numeric: true }) <= 0
  )
    throw Error("Version");
  const ids = (p: Pack) =>
    lessons(p).flatMap((l) => [l.id, ...l.exercises.map((x) => x.id)]);
  const next = new Set(ids(course));
  if (ids(current).some((id) => !next.has(id))) throw Error("Incompatible IDs");
  return course;
}
export function community(value: unknown) {
  const p = pack.parse(value);
  if (p.id === "python" || p.id.length > 15) throw Error("ID");
  const name = (id: string) => "local-" + p.id + "-" + id;
  for (const l of lessons(p)) {
    l.id = name(l.id);
    l.requires = l.requires.map(name);
    for (const x of l.exercises) x.id = name(x.id);
  }
  return pack.parse(p);
}
