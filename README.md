# mv-recipes-web

Official MangaVerse **Web + Desktop** recipe monorepo.

Every shop lives in its own folder under `shops/<shopId>/` with per-shop channels, per-version releases, automatic signing to GitHub Pages, and automatic `<shopId>@<version>` Git tags and GitHub Releases.

## Registry

- Live Pages: https://brainervirus.github.io/mv-recipes-web/
- Registry index: https://brainervirus.github.io/mv-recipes-web/index.json
- Per-version signed bundle: `https://brainervirus.github.io/mv-recipes-web/signed/<shopId>/<version>.json`
- Latest alias bundle: `https://brainervirus.github.io/mv-recipes-web/signed/<shopId>.json`

## Per-shop workflow (zero manual signing)

1. **Add a new nightly-only shop:**
   - Create `shops/<id>/shop.json` with `"channels": { "nightly": { "status": "available", "release": "1.0.0" } }` (or `"status": "draft"` to show only in Developer Mode). Omit `"stable"`.
   - Put the recipe at `shops/<id>/releases/1.0.0.json`.
   - Push/merge to `main` → CI validates, signs `signed/<id>/1.0.0.json` + `signed/<id>.json`, deploys GitHub Pages, and creates Git tag + pre-release `<id>@1.0.0`.
2. **Release a new version on nightly while keeping stable on the old version:**
   - Add `shops/<id>/releases/1.1.0.json`.
   - Add `"1.1.0": { "revision": 2, "minHostVersion": "..." }` to `releases` in `shop.json` and set `channels.nightly.release` to `"1.1.0"` (leave `channels.stable.release` on `"1.0.0"`).
   - Both `signed/<id>/1.0.0.json` and `signed/<id>/1.1.0.json` are signed and served side-by-side!
3. **Promote a version to stable:**
   - Set `channels.stable` to `{ "status": "available", "release": "<version>" }` in `shop.json` and push to `main`.
   - CI automatically promotes the GitHub Release `<id>@<version>` from pre-release to full release!
