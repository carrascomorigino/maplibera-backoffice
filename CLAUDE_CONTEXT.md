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

_Last updated: 2026-12-25 - branch `claude/translated-captions-and-specialties` - 72 commits total._

### Runtime & tooling

- Package: `maplibera-backoffice` v0.0.0 (npm@11.12.1)
- Runtime deps: 17 - dev deps: 14
- Spec files under `src/`: 70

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
| `organizations` | organizations-list | 2 | 1 | 4 |
| `professionals` | professionals-list | 3 | 1 | 8 |
| `public-figures` | public-figures-list | 2 | 1 | 4 |
| `resources` | resources-list | 3 | 1 | 9 |

### Recent commits

- **(this commit)** 2026-12-25 - feat: keep captions and specialty texts for each language _(Gino Carrasco)_
- `7ca5d88` 2026-12-24 - Merge pull request #31 from carrascomorigino/claude/log-round2-import _(Gino Carrasco Mori)_
- `6893116` 2026-12-24 - docs: log the live import of 35 drafts _(Gino Carrasco)_
- `edc39bd` 2026-12-24 - Merge pull request #30 from carrascomorigino/claude/match-mapagino-web-style _(Gino Carrasco Mori)_
- `bfaffa1` 2026-12-24 - chore(claude): use the global plan critic, start brainstorming by hand _(Gino Carrasco)_
- `6013009` 2026-12-24 - docs: add review of the back office against the app _(Gino Carrasco)_
- `f37bce8` 2026-12-24 - Merge pull request #29 from carrascomorigino/claude/match-mapagino-web-style _(Gino Carrasco Mori)_
- `6f59e94` 2026-12-24 - docs(seed): add second round of vegan content drafts _(Gino Carrasco)_
- `4b4c132` 2026-12-24 - docs: log the live deploy and the import of 41 drafts _(Gino Carrasco)_
- `5986535` 2026-12-24 - feat: add draft content, fix AXE errors, reorder by keyboard _(Gino Carrasco)_
- `8d9923a` 2026-12-24 - feat: add public figures, games and certification screens _(Gino Carrasco)_
- `ee42eaa` 2026-12-24 - feat: add trash with restore, and removal of professionals _(Gino Carrasco)_

### Files touched by the last commit

- `.claude/WORK_LOG.md`
- `src/app/core/i18n/models/language.model.ts`
- `src/app/core/i18n/translations/en.ts`
- `src/app/core/i18n/translations/es.ts`
- `src/app/features/guide/components/country-select/country-select.spec.ts`
- `src/app/features/guide/components/country-select/country-select.ts`
- `src/app/features/guide/components/section-form-drawer/section-form-drawer.ts`
- `src/app/features/guide/models/section.model.ts`
- `src/app/features/guide/services/section.service.ts`
- `src/app/features/news/components/news-form-drawer/news-form-drawer.ts`
- `src/app/features/news/models/news-item.model.ts`
- `src/app/features/news/services/news-item.service.ts`
- `src/app/features/organizations/components/organization-form-drawer/organization-form-drawer.ts`
- `src/app/features/organizations/models/organization.model.ts`
- `src/app/features/organizations/services/organization.service.ts`
- `src/app/features/professionals/components/professional-form-drawer/professional-form-drawer.html`
- `src/app/features/professionals/components/professional-form-drawer/professional-form-drawer.spec.ts`
- `src/app/features/professionals/components/professional-form-drawer/professional-form-drawer.ts`
- `src/app/features/professionals/components/specialty-fields/doctor-fields-form/doctor-fields-form.ts`
- `src/app/features/professionals/models/professional.model.ts`
- _...and 17 more file(s)._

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
