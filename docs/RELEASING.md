# Releasing

Releases are **commit-driven**. Every push to `master` runs
[`.github/workflows/release.yml`](../.github/workflows/release.yml): semantic-release reads the conventional
commits since the last tag (`feat` → minor, `fix`/`perf`/`refactor`/`revert` → patch; `build`, `chore`, `ci`,
`docs`, `style`, `test` release nothing) and, when a release is due, runs the steps in
[`.releaserc.json`](../.releaserc.json):

1. **Prepare:** goreleaser cross-compiles all six targets into `dist/` archives;
   `npm/build-platform-packages.mjs` turns them into the per-platform npm packages under `npm/dist/`;
   `scripts/stamp-version.mjs` sets the launcher's `version` and pins one `optionalDependency` per platform
   package to it.
2. **Publish:** the platform packages (`scripts/publish-platform-packages.mjs`), the Homebrew cask in
   `meabed/homebrew-tap`, the npm launcher package (`dev-code-proxy`), and the GitHub Release with the archives
   and checksums.

The committed `package.json` keeps `version` `0.0.0` and no `optionalDependencies`: the release writes both in
the CI checkout only, so the repo never shows a stale pin (the release summary reads `0.0.0` as "nothing
released").

Distribution channels: **npx / npm** and **Homebrew** (both pull from the GitHub
Release artifacts).

## One-time prerequisites

| What | Where | Notes |
| --- | --- | --- |
| [Trusted publisher](https://docs.npmjs.com/trusted-publishers) | npm settings of `dev-code-proxy` and each `dev-code-proxy-<os>-<arch>` | GitHub Actions, `meabed/dev-code-proxy`, `release.yml`, npm publish allowed; no npm token is stored. `dev-code-proxy-win32-x64` has no entry: npm's spam filter refuses the name (support can lift it), so Windows x64 downloads the binary from the GitHub release |
| `GH_PAT` | repo secret | PAT with contents:write for the tap repo (the workflow passes it as `HOMEBREW_TAP_GITHUB_TOKEN`) |
| `meabed/homebrew-tap` | a repo | public repo; `scripts/publish-homebrew.mjs` pushes the cask goreleaser writes (`Casks/dcp.rb`) |

`GITHUB_TOKEN` is provided automatically by Actions.

```bash
gh secret set GH_PAT --repo meabed/dev-code-proxy
gh repo create meabed/homebrew-tap --public --description "Homebrew tap"
```

## Cut a release

Push a `feat:` or `fix:` commit to `master`. To see what would be released without publishing, run the `release`
workflow by hand with `dry-run` checked (or `bun run release:dry` locally).

Watch it:

```bash
gh run watch --repo meabed/dev-code-proxy
gh release view v0.1.0 --repo meabed/dev-code-proxy
npm view dev-code-proxy version
```

## Test the build locally first

No publish — just prove the matrix compiles and archives:

```bash
goreleaser release --snapshot --clean --skip=publish,announce
ls dist/                       # archives + checksums
node npm/build-platform-packages.mjs 0.0.0-test
ls npm/dist/                   # per-platform npm packages
```

After a release, users update with **`dcp update`** (self-update for standalone
binaries; prints `brew upgrade dcp` / `npm i -g dev-code-proxy@latest` for managed
installs).
