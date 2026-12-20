#!/usr/bin/env node
// Stamp a release into the root launcher package.json: sets `version` and pins one
// optionalDependency per platform package that npm/build-platform-packages.mjs
// generated in npm/dist/. The committed package.json keeps version 0.0.0 and no
// pins, so the repo never shows a stale release.
// Usage: node scripts/stamp-version.mjs <version>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  console.error("usage: node scripts/stamp-version.mjs <semver>");
  process.exit(1);
}

const distRoot = join("npm", "dist");
const platformPkgs = existsSync(distRoot)
  ? readdirSync(distRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
  : [];
if (platformPkgs.length === 0) {
  console.error(`no platform packages in ${distRoot} — run npm/build-platform-packages.mjs first`);
  process.exit(1);
}

const path = "package.json";
const pkg = JSON.parse(readFileSync(path, "utf8"));
pkg.version = version;
pkg.optionalDependencies = Object.fromEntries(platformPkgs.map((name) => [name, version]));
writeFileSync(path, JSON.stringify(pkg, null, 2) + "\n");
console.log(`stamped ${path} → ${version} (${platformPkgs.length} optionalDependencies pinned)`);
