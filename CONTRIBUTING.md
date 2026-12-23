<!--
SPDX-FileCopyrightText: 2026 José M. Requena Plens
SPDX-License-Identifier: MIT
-->

# Contributing to kleidos-dev/cla

This repository holds the agreement itself, so a few rules are stricter than elsewhere in Kleidos.

- **Contributions here are covered by the agreement too.** Sign it the usual way, on your pull request.
- **The agreement texts are frozen.** `agreements/v1/individual.md` and `entity.md` are generated verbatim and are never edited; `addendum.md` and `SHA256SUMS` change only as a new version (`agreements/v2/`, a new entry in `registry/config.json`, a new acceptance sentence), never in place once anyone has accepted them. A typo fix in a binding text is a new version. Version 2 was corrected in place once, on 2026-12-04, by the owner's decision, while the register held no acceptance of it ([registry/README.md](registry/README.md)). Pull requests that edit `agreements/v1/` are closed.
- **The register is written only by `record.yml`.** Do not open pull requests against the `signatures` branch. To correct or remove an entry, write to <mail@kleidos.dev>.
- **Exemptions and entities** (`registry/config.json`, `registry/entities.json`) are changed by the owner only, in signed commits with an `entity:` subject for entities.
- **Changes to `.github/` wait for a maintainer** (`@kleidos-dev/maintainers`): the bot never approves their checks automatically. You do not need to mention anyone: every pull request asks the maintainers for a review on its own, through `CODEOWNERS`.

## Working on the code

```sh
cd worker
npm ci
npm run check:agreement   # the digests
npm run lint              # ESLint on the Kleidos quality kit's base
npm run typecheck
npm test                  # vitest in the Workers runtime, GitHub mocked
npm run test:coverage     # the same, held to 100 %, to tests/floors and tests/exclusions, and to the number of tests
npm run test:scripts      # the setup scripts and the agreement gate against a mock
npm run test:workflows    # record.yml and verify.yml as GitHub runs them
cd .. && python3 -m unittest discover -s registry/tests
```

What each test gate measures and refuses, the mutants included, and how to run each one by hand is in [docs/testing.md](docs/testing.md).

The Worker's tools need Node.js 26 or later. `npm run typecheck` runs TypeScript 7 (`tsc`, installed as `@typescript/native`); the package named `typescript` is TypeScript 6's API (`@typescript/typescript6`, with its `tsc6`), because typescript-eslint imports the compiler API by that name: typescript-eslint 8.77.0 still requires typescript <6.1.0 as a peer and reads TypeScript 7.1's API only through an experimental backend. The two names go back to one `typescript` once typescript-eslint reads TypeScript 7's API by default.

The checks come from the Kleidos quality kit ([kleidos-dev/.github](https://github.com/kleidos-dev/.github), `docs/quality.md`), which is run by its name and not held here: CI calls its entry workflows at `@v3`, every CI job but this repository's own (the Worker's, the setup scripts' and workflows', the pages', the mutants', the floors' and the coverage reports') is one of theirs, and the pre-commit hooks take it at a release tag. Its base configurations, with their record `SOURCE.json`, live in `.github/quality/`. With the kit checked out beside this repository at its branch `v3`, install its pinned tools and the hooks once, then run every hook on every file:

```sh
python3 -m pip install --require-hashes -r ../.github/quality/requirements-tools.txt
pre-commit install --hook-type pre-commit --hook-type commit-msg
pre-commit run --all-files   # the kit's policy, typos, gitleaks, REUSE, markdownlint, ruff, mypy, actionlint, zizmor, the digests
```

Everything in CI runs with a read-only token and no secret. Commit messages follow the Kleidos rules (imperative subject of at most 72 columns, body wrapped at 72, no AI attribution); the commit-msg hook checks them locally and CI's `⚡ Quick` on every pull request. Markdown is never hard-wrapped: one line per paragraph. Files are in English (US spelling, except the binding texts' own words, which `.typos.toml` lists). Every file that can carry a comment starts with both REUSE lines, in a comment at its top, copyright first: the copyright line names the year of the file's first commit and José M. Requena Plens (no e-mail address), the license line says MIT; `python3 ../.github/quality/spdx_headers.py --repo . --write`, from the kit's checkout, adds them. A file that cannot carry one (JSON, the texts the Worker serves byte for byte) is stated in `REUSE.toml`; `reuse lint` must pass. A rule of the kit turned off or narrowed here is an entry in `.github/quality/waivers.toml`, with its reason.

The Worker has no runtime dependency and must keep none: WebCrypto and `fetch` only. Its log lines go through `src/log.ts`, which keeps an allowlist of fields; a test fails if any flow logs a token, a key, an OAuth parameter, a cookie, an email or an address.
