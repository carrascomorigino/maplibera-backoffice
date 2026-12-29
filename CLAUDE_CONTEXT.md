# CLAUDE_CONTEXT.md

Working context for AI agents (Claude Code and friends) on **maplibera-backoffice**.

- **Hand-written sections** below describe intent, product decisions and current focus. Edit them freely.
- The **auto-generated block** at the bottom is rewritten by `.hooks/update-context.js` after every commit (via `.husky/post-commit`). Do not edit it by hand.
- Coding rules live in [.claude/CLAUDE.md](.claude/CLAUDE.md) and [AGENTS.md](AGENTS.md); this file is _state_, not _rules_.

---

## Product overview

Backoffice (admin panel) for **Maplibera**: content editors manage the public app's
content through feature modules. Product-facing copy is Spanish; all code, files,
folders and route paths are English.

Content modules shipped so far:

| Module        | Route base      | Purpose                                                                |
| ------------- | --------------- | ---------------------------------------------------------------------- |
| Guide         | `guide`         | Sections and questions (rich content, slugs, country availability)     |
| Resources     | `resources`     | Category-based content (recipe, nutrition, app, multimedia field sets) |
| News & Events | `news`          | Noticias y Eventos                                                     |
| Organizations | `organizations` | Organizaciones                                                         |

## Stack

- **Angular v21**, standalone components only, signals for state, SSR enabled
  (`src/server.ts` Express + hydration with event replay in `src/app/app.config.ts`).
- **Angular Material** + **CDK** (drawers, forms, `cdkDropList` drag & drop) and
  **Tailwind CSS v4** for layout/utilities. Material theme: `src/material-theme.scss`.
- **Express 5** for the SSR server and for the standalone dev API (`src/api-server.ts`,
  run with `npm run dev:api`, proxied from `npm start` via `proxy.conf.json`).
- **Google Gemini via `@google/genai`** powers AI-suggested translations
  (`POST /api/translate`, handler shared by SSR and dev API through
  `src/server/register-translate-route.ts`). Needs `GEMINI_API_KEY` in `.env`.
- **Vitest + jsdom** through `@angular/build:unit-test`. Features are built test-first.

## State & persistence

- No NgRx. Each feature has a root-provided service owning a private `signal`, exposing
  a `computed()` view; components never keep local copies of service-owned state.
- Persistence is **HTTP against the backend** (`maplibera-backend`), reached through the
  `API_BASE_URL` token: `/backend` in development (proxied by `proxy.conf.json` to
  `http://localhost:8081`) and an absolute origin in production, swapped in by
  `angular.json`'s `fileReplacements`. The only remaining `localStorage` is the UI language.
- Sessions come from **Firebase Auth**, wrapped by `src/app/core/auth/`. `authGuard` blocks
  every data route until Firebase has resolved the session, which is also what guarantees the
  feature services are constructed with a token in hand.

## i18n & AI translation

- Language state: `src/app/core/i18n/language.service.ts`; UI strings in
  `src/app/core/i18n/translations/{en,es}.ts` (TypeScript dictionaries, not a DB table).
- Content translations are per-entity fields edited in the feature drawers, with
  AI suggestions from `translation-suggestion.service.ts` and staleness tracking in
  `stale-translation-suggestion-cache.service.ts` (`src/app/shared/services/`).
- Without `GEMINI_API_KEY` the suggestion feature degrades to showing untranslated
  source text; nothing else in the app depends on it.

## Not present in this repo

Recorded explicitly so agents don't assume otherwise:

- No React, no SQL database / ORM, no Anthropic SDK, no Redis or caching layer.
- No device-detection module, no e2e framework, no lint script (Prettier formatting only).

## Current focus

- _(update this section as work moves)_ Last shipped: Organizations module (PR #10).
- In progress: none recorded.
- Next up: see `docs/superpowers/specs/` for the newest design spec.

## How this file stays current

```bash
node .hooks/update-context.js
```

Runs automatically from `.husky/post-commit` after each commit, rewrites only the block
below, and folds the result into that same commit with `git commit --amend`, so the
working tree is left clean. `node .hooks/update-context.js --check` exits non-zero when
the block is out of date (useful in CI).

Because the block ships inside the commit it describes, it cannot name that commit's own
hash — the amend changes it. Hence the stamp carries a date and branch only, and HEAD
appears in the commit list as **(this commit)**. Keep any new field a fixed point of the
amend, or the file will never settle.

The hook refuses to amend and simply leaves the file modified when rewriting history
would be wrong: a rebase, merge, cherry-pick, revert or bisect is in progress, HEAD is a
merge commit, HEAD already exists on a remote, or commit signing is enabled. Escape
hatches: `HUSKY=0 git commit …` skips husky entirely, `CLAUDE_CONTEXT_AMEND=1 git commit …`
regenerates without amending.

Since every commit now touches this file, merging two active branches will usually
conflict here. Never resolve it by hand — the block is generated, so take either side and
rebuild it:

```bash
git checkout --ours CLAUDE_CONTEXT.md && node .hooks/update-context.js && git add CLAUDE_CONTEXT.md
```

---

<!-- AUTO:BEGIN - generated by .hooks/update-context.js, do not edit by hand -->

_Last updated: 2026-12-29 - branch `claude/delete-forever-and-old-items-banner` - 94 commits total._

### Runtime & tooling

- Package: `maplibera-backoffice` v0.0.0 (npm@11.12.1)
- Runtime deps: 17 - dev deps: 14
- Spec files under `src/`: 75

### Runtime dependencies

- `@angular/animations` ^21.2.19
- `@angular/cdk` ^21.2.14
- `@angular/common` ^21.2.0
- `@angular/compiler` ^21.2.0
- `@angular/core` ^21.2.0
- `@angular/forms` ^21.2.0
- `@angular/material` ^21.2.14
- `@angular/platform-browser` ^21.2.0
- `@angular/platform-server` ^21.2.0
- `@angular/router` ^21.2.0
- `@angular/ssr` ^21.2.19
- `@google/genai` ^2.16.0
- `dotenv` ^17.4.2
- `express` ^5.1.0
- `firebase` ^12.18.0
- `rxjs` ~7.8.0
- `tslib` ^2.3.0

### npm scripts

- `npm run ng` -> `ng`
- `npm run start` -> `ng serve`
- `npm run start:local` -> `ng serve --configuration local`
- `npm run dev:api` -> `tsx watch src/api-server.ts`
- `npm run build` -> `ng build`
- `npm run watch` -> `ng build --watch --configuration development`
- `npm run test` -> `ng test`
- `npm run serve:ssr:maplibera-backoffice` -> `node dist/maplibera-backoffice/server/server.mjs`
- `npm run prepare` -> `husky || true`

### Feature modules

| Feature | Pages | Components | Services | Specs |
| --- | --- | --- | --- | --- |
| `auth` | login | 0 | 0 | 1 |
| `dashboard` | dashboard | 0 | 0 | 1 |
| `guide` | sections-list | 4 | 1 | 6 |
| `news` | news-list | 2 | 1 | 5 |
| `old-items` | - | 2 | 1 | 3 |
| `organizations` | organizations-list | 2 | 1 | 4 |
| `professionals` | professionals-list | 3 | 1 | 8 |
| `public-figures` | public-figures-list | 2 | 1 | 4 |
| `resources` | resources-list | 3 | 1 | 9 |

### Recent commits

- **(this commit)** 2026-12-29 - test: start each spec with a clean language setting _(Gino Carrasco)_
- `2ca1baa` 2026-12-29 - Merge pull request #3 from carrascomorigino/claude/add-reminder-banner-task _(Gino Carrasco Mori)_
- `227ca2d` 2026-12-29 - docs: add a reminder banner to the delete forever task _(Gino Carrasco)_
- `6a0a907` 2026-12-29 - Merge pull request #2 from carrascomorigino/claude/queue-delete-forever-button _(Gino Carrasco Mori)_
- `8bb2e5b` 2026-12-29 - docs: queue the delete forever button _(Gino Carrasco)_
- `2a0c574` 2026-12-29 - Merge pull request #1 from carrascomorigino/claude/turn-off-auto-translate _(Gino Carrasco Mori)_
- `518bc99` 2026-12-29 - build(hosting): deploy the back office to Firebase Hosting _(Gino Carrasco)_
- `3e2a8a4` 2026-12-29 - feat(translations): turn off automatic translation _(Gino Carrasco)_
- `99ef8ba` 2026-12-28 - chore: keep app data out of git _(Gino Carrasco)_
- `c55cd83` 2026-12-28 - Merge pull request #38 from carrascomorigino/claude/mark-required-form-fields _(Gino Carrasco Mori)_
- `5373a17` 2026-12-28 - feat(forms): mark required fields and drop optional texts _(Gino Carrasco)_
- `da1dd64` 2026-12-28 - Merge pull request #37 from carrascomorigino/claude/add-no-credit-picture-rule _(Gino Carrasco Mori)_

### Files touched by the last commit

- `src/app/features/guide/components/country-select/country-select.spec.ts`
- `src/app/features/guide/components/section-form-drawer/section-form-drawer.spec.ts`
- `src/app/features/guide/components/section-list-item/section-list-item.spec.ts`
- `src/app/features/guide/pages/sections-list/sections-list.page.spec.ts`
- `src/app/features/news/components/news-card/news-card.spec.ts`
- `src/app/features/news/components/news-form-drawer/news-form-drawer.spec.ts`
- `src/app/features/organizations/components/organization-form-drawer/organization-form-drawer.spec.ts`
- `src/app/features/organizations/components/organization-list-item/organization-list-item.spec.ts`
- `src/app/features/organizations/pages/organizations-list/organizations-list.page.spec.ts`
- `src/app/features/professionals/components/professional-card/professional-card.spec.ts`
- `src/app/features/professionals/components/professional-form-drawer/professional-form-drawer.spec.ts`
- `src/app/features/public-figures/components/public-figure-form-drawer/public-figure-form-drawer.spec.ts`
- `src/app/features/public-figures/components/public-figure-list-item/public-figure-list-item.spec.ts`
- `src/app/features/public-figures/pages/public-figures-list/public-figures-list.page.spec.ts`
- `src/app/features/resources/components/resource-card/resource-card.spec.ts`
- `src/app/features/resources/components/resource-form-drawer/resource-form-drawer.spec.ts`
- `src/app/shared/components/image-carousel/image-carousel.spec.ts`
- `src/app/shared/components/selection-toolbar/selection-toolbar.spec.ts`

### Design specs

- [2026-08-07-organizations-module-design.md](docs/superpowers/specs/2026-08-07-organizations-module-design.md)
- [2026-08-07-news-events-module-design.md](docs/superpowers/specs/2026-08-07-news-events-module-design.md)
- [2026-08-07-guide-question-detail-linked-section-country-availability-design.md](docs/superpowers/specs/2026-08-07-guide-question-detail-linked-section-country-availability-design.md)
- [2026-08-06-resources-module-design.md](docs/superpowers/specs/2026-08-06-resources-module-design.md)
- [2026-08-06-guide-sections-slug-and-rich-content-design.md](docs/superpowers/specs/2026-08-06-guide-sections-slug-and-rich-content-design.md)
- [2026-08-06-guide-section-question-design.md](docs/superpowers/specs/2026-08-06-guide-section-question-design.md)
- [2026-08-06-guide-content-translations-design.md](docs/superpowers/specs/2026-08-06-guide-content-translations-design.md)
- [2026-08-06-global-language-selector-i18n-design.md](docs/superpowers/specs/2026-08-06-global-language-selector-i18n-design.md)

<!-- AUTO:END -->
