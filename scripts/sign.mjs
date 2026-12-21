import { sign, createPublicKey } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const key = readFileSync(process.env.INDENT_PACK_KEY);
const payload = JSON.stringify({
  engine: 1,
  course: JSON.parse(readFileSync("content/python.json")),
});
writeFileSync(
  "pack.json",
  JSON.stringify({
    payload,
    signature: sign(null, Buffer.from(payload), key).toString("base64"),
  }),
);
console.log(
  "VITE_PACK_KEY=" +
    Buffer.from(
      createPublicKey(key).export({ format: "jwk" }).x,
      "base64url",
    ).toString("base64"),
);
