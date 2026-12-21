import {
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { join, basename } from "node:path";
import assert from "node:assert/strict";

const { GITHUB_REPOSITORY: repo, INDENT_UPDATER_PUBLIC_KEY: pubkey } =
  process.env;
const version = JSON.parse(readFileSync("src-tauri/tauri.conf.json")).version;
const targets = [
  "darwin-aarch64",
  "darwin-x86_64",
  "linux-x86_64",
  "windows-x86_64",
];
const [mode, platform] = process.argv.slice(2);
const directory = "release";
mkdirSync(directory, { recursive: true });
const write = (name, value) =>
  writeFileSync(join(directory, name), JSON.stringify(value, null, 2));
assert(/^[\w.-]+\/[\w.-]+$/.test(repo ?? ""));
const releases = "https://github.com/" + repo + "/releases";
if (mode === "configure") {
  assert(pubkey?.trim(), "Missing public key");
  write("signed.json", {
    bundle: { createUpdaterArtifacts: true },
    plugins: {
      updater: {
        pubkey: pubkey.trim(),
        requireSignedVersion: true,
        endpoints: [releases + "/latest/download/latest.json"],
      },
    },
  });
} else if (mode === "collect") {
  assert(targets.includes(platform));
  const path = "src-tauri/target/release/bundle";
  const files = readdirSync(path, { recursive: true });
  const update = files.find((name) =>
    /\.(app\.tar\.gz|AppImage|exe)\.sig$/.test(name),
  );
  for (const entry of files.filter((name) =>
    /\.(dmg|deb|AppImage|exe|app\.tar\.gz)(\.sig)?$/.test(name),
  )) {
    copyFileSync(
      join(path, entry),
      join(directory, platform + "-" + basename(entry)),
    );
  }
  if (pubkey) {
    assert(update, "Missing signed update");
    const filename = platform + "-" + basename(update, ".sig");
    const signature = readFileSync(join(path, update), "utf8").trim();
    assert(signature);
    write(platform + ".json", {
      url:
        releases + "/download/v" + version + "/" + encodeURIComponent(filename),
      signature,
    });
  }
} else if (mode === "manifest") {
  const platforms = Object.fromEntries(
    targets.map((name) => [
      name,
      JSON.parse(readFileSync(join(directory, name + ".json"))),
    ]),
  );
  write("latest.json", { version, platforms });
} else throw new Error("Expected configure, collect or manifest");
