# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## This site: seonggeun-ahn.github.io (read first)

This repo is Seonggeun Ahn's personal site, created from the al-folio template. These notes take precedence over the template guidance below wherever they disagree.

**Working rules from the site owner**

- Always reply in Korean (code, paths and commit messages may stay in English).
- Commit and push only when the owner asks.
- Before deleting any file, list it and wait for confirmation.
- Ask instead of guessing when something is unclear or needs a decision.
- Locally, the owner runs the preview server; do not start `jekyll serve` yourself. In a cloud session, verify with a build to a scratch folder or on the live site after a push.
- In Korean prose on the site, do not use the long dash (—).

**Where things are**

- Deployment: `url: https://seonggeun-ahn.github.io` with an **empty** `baseurl`. The `/al-folio` baseurl described in AGENTS.md is the template's and does not apply here. Pushing to `main` deploys via `.github/workflows/deploy.yml` to `gh-pages`.
- Look: black-and-white minimal, Pretendard everywhere, dark mode kept. Site styles live in `assets/_sass/_custom.scss` (not `_sass/`): jekyll-cache-bust hashes `assets/_sass/` for `main.css?v=...`, so styles elsewhere would leave browsers on stale CSS.
- Menu: About, CV (opens the PDF in a new tab via `nav_url`), Molecule. Other template pages stay hidden (`nav: false`).
- About: `_layouts/home.liquid`, `_data/profile.yml`, `_data/experience.yml` (ko/en per entry), bio text in `_includes/bio/en.md` and `ko.md`. A live LJ13 under the photo heats up when rubbed.
- Languages: the header EN | KOR switch (EN default) shows `.lang-en` or `.lang-ko` copies site-wide; codes in `_data/languages.yml`. Menu labels stay in English.
- Molecule page: `_pages/molecule.md` and `assets/js/playground/molecule.js` (DW4 2D, LJ13 and LJ55 3D, energy panel, `#lj13` links). Script URLs use `| bust_file_cache`.
- Local overrides of theme files: `_includes/header.liquid` and `assets/css/main.scss`. After editing them run `bundle exec al-folio upgrade overrides accept <path>` and commit `.al-folio-overrides.yml`.
- Template CI that only applies upstream is guarded or disabled (Lighthouse Badger); Ruby is pinned to `3.3` in workflows.

## Template guidance (al-folio)

@AGENTS.md

`AGENTS.md` (imported above) is the **authoritative** agent entry point: change routing, the stop sign for gem-owned paths, the three silent failure modes, and the validated command set. Keep it short and ecosystem-neutral. Cross-repo architecture — the wrapper/tag/gem delegation table, feature gating, the v1 config contract, local overrides — lives in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md); area-to-gem ownership lives in [`docs/BOUNDARIES.md`](docs/BOUNDARIES.md).

**Read those three before editing anything.** Everything below is Claude-specific or longer-form operational detail that does not belong in the short entry point. Do not restate facts from those files here — link to them.

## Daily dev loop

```bash
bundle install                                # ruby gems
bundle exec jekyll serve                      # dev server → http://localhost:4000/al-folio/  (NOTE baseurl)
bundle exec jekyll build --baseurl /al-folio  # production-style build to _site/
bash test/integration_distill.sh              # run ONE integration test (any of the seven in test/)
npm run test:visual:update                    # refresh playwright snapshots after intentional UI change
bundle exec al-folio upgrade apply --safe     # deterministic codemods (font-weight-* → font-*, remote→local URLs)
bundle exec al-folio upgrade overrides diff <path>    # then `overrides accept <path>` to acknowledge an override
```

## Optional toolchains

- **Jupyter posts.** `bin/setup-python-deps` installs _only_ `jupyter` and `nbconvert` (via `pip --user --break-system-packages`) for `jekyll-jupyter-notebook`. It does **not** read `requirements.txt`. Missing `jupyter-nbconvert` is warn-and-continue; notebook rendering is skipped.
- **Everything else Python.** [`requirements.txt`](requirements.txt) is the fuller list and must be installed separately (`python3 -m pip install -r requirements.txt`): `rendercv[full]` for CV rendering, `scholarly` for `bin/update_scholar_citations.py`, plus `nbconvert` and `pyyaml`.
- **Responsive images.** `imagemagick.enabled: true` needs ImageMagick `convert` on `PATH`.
- **Manual deploy.** `bin/deploy` is the manual `gh-pages` build + purgecss + force-push path; CI normally deploys. `purgecss` is not a devDependency — install it with `npm install -g purgecss`.

## Docker serving model (v1-specific)

`docker compose up -d` bind-mounts the repo to `/srv/jekyll` and runs `bin/entry_point.sh`, which serves with `--force_polling --destination /tmp/_site`. The build output deliberately goes to **container-local `/tmp/_site`, not the bind-mounted `_site`** — writing `_site` back across the host bind mount caused write deadlocks. The container also `inotifywait`s `_config.yml` and restarts Jekyll on change (config edits aren't hot-reloaded by `--watch`). Verify with the `/al-folio` baseurl: `curl -fsS http://127.0.0.1:8080/al-folio/`. `docker-compose-slim.yml` pulls a prebuilt `:slim` image instead of building locally.

## CI gates and the style contract

`npm run lint:style-contract` (`test/style_contract.js`) is the automated enforcement of the thin-starter boundary and will fail CI if you cross it. Beyond the forbidden paths listed in `AGENTS.md`, it also asserts that `_config.yml` keeps `theme: al_folio_core` and the required plugins, that the `third_party_libraries` SRI pins are present, and that the `al_math` Gemfile pin stays on a released version rather than a git branch.

Other gates:

- `unit-tests.yml` — style contract plus all seven `test/integration_*.sh` scripts (`comments`, `plugin_toggles`, `distill`, `bootstrap_compat`, `upgrade_cli`, `css_minify`, `new_plugins`).
- `visual-regression.yml` — Playwright on chromium + webkit, diffing the candidate build against a `v0.16.3` baseline worktree served on `:4100` via `BASELINE_URL`.
- `upgrade-check.yml` — `bundle exec al-folio upgrade audit`.
- `prettier.yml` — Prettier with `@shopify/prettier-plugin-liquid` and `printWidth: 150`. Run `npm run lint:prettier` before pushing; `npx prettier . --write` fixes.
- `update-tocs.yml` — regenerates `<!--ts-->…<!--te-->` blocks in changed root and `docs/` Markdown files. If you add or rename a heading, expect a follow-up auto-commit on `main`.

## Gem version pins

`Gemfile` pins every `al-*` gem to an exact released version in `group :al_folio_plugins`, and `_config.yml` lists the same gems under `plugins:`. Read the current pins from the `Gemfile` rather than trusting any version quoted in prose — including here. To test a gem fix against this site, repoint the `Gemfile` at a sibling checkout (`path:`, `git:`, or `branch:`) and `bundle install`; see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#working-on-a-gem-alongside-the-starter). Revert the pin before committing.
