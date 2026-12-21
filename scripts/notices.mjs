import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const list = JSON.parse(
  execFileSync("pnpm", ["licenses", "list", "--prod", "--json"]),
);
let result = "Indent · Third-party notices\n\n";
for (const [license, items] of Object.entries(list))
  for (const item of items) {
    result +=
      "\n" +
      item.name +
      " " +
      item.versions.join(", ") +
      " · " +
      license +
      "\n" +
      (item.homepage || "") +
      "\n";
    for (const path of item.paths)
      for (const file of readdirSync(path).filter((f) =>
        /^(licen[cs]e|notice|thirdpartynotices)(\.txt|\.md)?$/i.test(f),
      ))
        result += readFileSync(path + "/" + file, "utf8") + "\n";
  }
result +=
  "\nPython · Python Software Foundation License · https://docs.python.org/3/license.html\nPyodide · https://github.com/pyodide/pyodide/tree/0.29.5\n";
const { packages } = JSON.parse(
  execFileSync(
    "cargo",
    [
      "metadata",
      "--locked",
      "--format-version",
      "1",
      "--filter-platform",
      process.argv[2] || "aarch64-apple-darwin",
    ],
    { cwd: "apps/desktop/src-tauri", maxBuffer: 32000000 },
  ),
);
result +=
  "\nRust dependency inventory including build tools · " +
  (process.argv[2] || "aarch64-apple-darwin") +
  "\n";
for (const p of packages)
  result +=
    p.name +
    " " +
    p.version +
    " · " +
    p.license +
    " " +
    (p.repository || "") +
    "\n";
writeFileSync("apps/web/public/NOTICE.txt", result);
