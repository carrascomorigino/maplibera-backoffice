# Work Log

A reverse-chronological log of decisions and completed work, for AI agents (and humans) picking this
project back up in a new session. `.claude/CLAUDE.md` documents the stable architecture;
[`.claude-resume.md`](../.claude-resume.md) (auto-regenerated on every commit) covers *what just
happened*; this file covers *why* — across many sessions, not just the last one.

**Maintenance rule for agents:** when you finish a meaningful piece of work (a merged PR, a fixed bug,
a non-obvious decision), add an entry at the top of the list below, in the same format as the existing
ones. Keep entries short — link the PR/commit for the diff itself, and use the entry for the *why* and
any follow-ups, not a restatement of the diff. Don't log routine/uncommitted exploration.

## 2026-12-31 — A link for each language of a resource (live)

**Live since 2026-12-31**, with the 11 works, the English of 6 guide topics and of 15 picture captions. Owner decision: only the sure links went
in. 20 items with a doubt stay as before, so they show in both languages: `doubtful` in `changes.js` of the backup folder, and the "?" in
`docs/language-links-2026-12-31.md`. **Done later that day:** the automatic translation counts; 19 of the 20 are
live with their links (`maplibera-backups/2026-12-31-doubt-links`), and Santa Fiesta stays.

The rule is in `CLAUDE.md` ("Which languages a resource shows in"). Books, multimedia and games have a link for each language
(`LanguageLinksInput`), and an app has its languages. The card says in which translated languages the phone app hides it.

- **An item from before starts with its one link in each language that it has a text in**, so a save changes nothing on the phone.
- **A form inside a form is not there yet at the first validity check:** `languageLinksValidator` is on the outer control too.
- **Data:** `maplibera-backups/2026-12-31-language-links` has the checks of each link, the script and its undo. Test it on the
  emulator first: `emulator-load.js`, then `apply.js`.

## 2026-12-31 — Vegan labels for the titles that are not in the app

Nothing was added to the app. The list is `docs/media-labels-2026-12-31.md`: one row for each work, with an id, the label or
the discard, the reason, the proof link and a doubt note. The owner chooses from it.

- **"clear"** = official page and no doubt. **"look first"** = weak proof or a call that could go the other way.
- **Calls not in the rules yet** are at the top of the list (9 points). If the owner changes one, the rows change too.
- **Before an item goes in:** open its page again, check hard content where the list says "?", and show the owner its texts.
- **The new list wins** over the older entry below: That's Why We Don't Eat Animals is `vegan`, I Could Never Go Vegan is
  `vegan-friendly`.
- **Names:** VGN lists short films from UnchainedTV with the same name as famous works. "Home on the Range" and "Bad Vegan: The
  Original Recipe" are not the Disney film and not the Netflix series. Compare the year and the text of the VGN list page.
- **Do not use:** theendofmeat.com, whenpigsescape.com, askekintza.org and tauromaquia.net show spam now. VGN forbids bulk
  copying of its pages in robots.txt.

---

## 2026-12-31 — Film and book lists compared

Nothing was added to the app. The full table (all titles, one row each) is `docs/media-compare-2026-12-31.md`.

- **Counts:** VGN 353 films and 249 books (same titles in Spanish). Wikipedia 73 and 19 (list page and animal rights category together). all-creatures 107 films.
  UPF 54 films. ProVeg España 17. App 30 films (2 more in the trash) and 8 books.
- **Spanish:** one search found no big book list. Unchecked leads from it, not in the app: Lucha animal, Animales. La
  revolución pendiente, Los derechos de los animales (Salt), Guía definitiva de iniciación al veganismo, Vegano fácil.
  UPF (read in the browser, scripts get 403) and ProVeg have films only.
- **Do not use:** plant-based.org (redirects to another site), icouldnevergovegan.com (same).
- **Already checked on the official page** (not in the app; the owner has not chosen yet; open the page again before
  publishing). `vegan`: How to Go (and Stay) Vegan, How to Argue With a Meat Eater, I Could Never Go Vegan (weak).
  `vegan-friendly`: Speciesism: The Movie, Christspiracy, HOGWOOD (hard images), The Last Pig, Peaceable Kingdom,
  Seaspiracy (hard images), Rowdy Girl, Esther the Wonder Pig (Spanish), That's Why We Don't Eat Animals.
  Not verified: Land of Hope and Glory (403), The End of Medicine (no official page).
- The list comparison is done: do not compare these lists again. All other titles in the table are **not** checked on
  an official page.

---

## 2026-12-31 — Source of the live pictures (do not ask the owner again)

Checked 38 live pictures. Wikimedia, Flickr, StockSnap (14): free license on the source page. Dominion, Pignorant, Open Food
Facts: credit in the data. Ghibli (2): accepted by the owner. Not checked: the rawpixel bullring (the site blocks scripts).
**18 pictures of the 6 first guide sections:** the owner says that another session added them; no source was found.
15 of them were replaced on 2026-12-31 with the CC0 or public domain pictures below (old and new side by side in
`docs/new-pictures-2026-12-31.html`). 3 old ones stay, no good free picture yet: the "stop eating animals" sign, the woman
with a pig, the child with a calf. Script and undo: `Documents/Development/maplibera-backups/2026-12-31-section-pictures/`,
`restore.js run-2026-12-31T06-48-43-341Z.json --write`. That undo puts the whole old documents back.

| Section | # | Source page | License |
|---|---|---|---|
| 0Rxtm | 1 | https://commons.wikimedia.org/wiki/File:Sus_scrofa_domesticus,_miniature_pig,_juvenile.jpg | CC0 |
| 0Rxtm | 2 | https://www.flickr.com/photos/41284017@N08/9306471022 | pdm |
| 0Rxtm | 3 | https://www.rawpixel.com/image/8733842/photo-image-public-domain-animal | cc0 |
| 0VIw2 | 1 | https://www.flickr.com/photos/96541566@N06/51957055789 | cc0 |
| 0VIw2 | 2 | https://www.flickr.com/photos/43288043@N04/51858976597 | pdm |
| 0VIw2 | 3 | https://commons.wikimedia.org/wiki/File:Kitchen_Companions,_Cooking_Together.jpg | CC0 |
| DACBC | 1 | https://www.flickr.com/photos/45843037@N03/23759873986 | pdm |
| DACBC | 2 | https://www.flickr.com/photos/93799642@N07/23605334758 | pdm |
| DACBC | 3 | https://www.flickr.com/photos/41284017@N08/7339544518 | pdm |
| DQBBx | 1 | https://www.flickr.com/photos/130902927@N03/17426232668 | pdm |
| DQBBx | 2 | https://commons.wikimedia.org/wiki/File:Rooster_in_Kathmandu,_Nepal.jpg | CC0 |
| DQBBx | 3 | https://commons.wikimedia.org/wiki/File:Inkognito._-_Flickr_-_simon_berger.jpg | CC0 |
| jTPRm | 1 | https://commons.wikimedia.org/wiki/File:Demonstration_gegen_Tierprodukte.jpg | CC0 |
| jTPRm | 3 | https://commons.wikimedia.org/wiki/File:Horses_grazing_at_the_Danje_Pasture_03.jpg | CC0 |
| w62By | 3 | https://commons.wikimedia.org/wiki/File:The_USDA_Farmers_Market_on_the_National_Mall_during_the_2023_market_season_is_the_Department%E2%80%99s_own_%E2%80%9Cliving_laboratory%E2%80%9D_for_farmers_market_operations_across_the_country_-_6.jpg | Public domain |

## 2026-12-31 — Film types, new texts and recipe pages are live

Order done: backend revision `maplibera-backend-00023-hfl`, back office, release app on the owner's phone, then
`migrate.js --write` (57 documents). The script, the undo and the sources are in
`Documents/Development/maplibera-backups/2026-12-30-types-seals-bullfights/`.

Owner decisions for the content:
- **Vegan labels:** never say that reading the ingredients is enough. A certified product is always better, and nobody
  is judged. "Auditoría" is right for V-Label and The Vegan Society; Certified Vegan reviews documents.
- **Bullfights** are a problem of many countries, so that section has no country filter now.
- An **international** organization does not speak of one country.
- **Humans are one more animal species.** Write "los demás animales". Also in the guide sections since 2026-12-31: 40 sentences
  in 15 sections. Fixed terms such as "origen animal" stay. Script and undo:
  `Documents/Development/maplibera-backups/2026-12-31-humans-are-animals/`,
  `restore.js run-2026-12-31T06-13-59-822Z.json --write`. This undo goes first, before the undo below.
- **Recipes:** pages with many vegan recipes, not single ones. The 12 single recipes are in the trash.
- **Hard documentaries:** nobody must watch them, but do not deny what happens.
- **To undo:** `restore.js run-2026-12-31T05-34-26-780Z.json --write`, then the old revision `maplibera-backend-00022-b99`.
- **Not confirmed:** the bullfight list is from June 2024, except Mexico and Colombia.

## 2026-12-30 — Short films, and animation as a mark

Owner decision: the type of a multimedia item says the format (film, short, series) and a checkbox "Es animación" says
how it is made. Before, the same kind of work was sometimes "Dibujo animado" and sometimes "Película" or "Serie". The
old type shows only while an item has it, as with books. Release order: backend, back office, app, data script.

## 2026-12-30 — "Contenido sensible" label

A checkbox in the resource form sets `sensitiveContent`; the card shows a warning label in the theme's tertiary color.
The description still says why. Release the backend first: the old one drops the flag in silence.

## 2026-12-30 — Books, vegan label and picture credits are live

Owner OK on 2026-12-30, after the screens were checked on local data. Order done: backend revision
`maplibera-backend-00020-tzd`, back office, release app on the owner's phone, `migrate.js --write` (87 documents, no
notes), then `add-pictures.js --write`.

- **5 pictures:** Dominion, Pignorant, Open Food Facts, Princess Mononoke, Pom Poko. The reason: these items had no
  picture before credits were allowed. Sources and licenses are in `pictures.md` in the data script folder.
- **Ghibli:** the site says "use freely within common sense". That is not a standard license. The owner accepted it.
- **No label** on `silver-spoon` and `beastars` (owner): one eats the pig, the other is not about real animals.
- **To undo:** first the pictures (`pictures-before-*.json`), then `restore.js run-2026-12-30T15-30-10-143Z.json --write`,
  then the back office, then `update-traffic` to `maplibera-backend-00019-j5k`. `restore.js` also removes the pictures.
- **Bug found on the screen:** the help text of the credit field covered the next field. Fixed before the deploy.
- **Escape** with a list open closed the whole form. `SelectEscapeDirective` stops that: import it in every form with a
  `mat-select`. Live since 2026-12-30.

## 2026-12-30 — Picture credits, and the critics of the books change

Owner decision, 2026-12-30: pictures that need a credit are allowed now. This changes the decision of 2026-12-28 (only
pictures with no credit): 5 items had no picture because of it. Each gallery picture can have `credit` (one text for
every language) and `creditUrl` (the page of the license). Both are optional.

- The credit is in the picture row of every form. Another picture in the row drops the stored credit.
- **Order:** this back office must be live before a picture with a credit is saved: the old one deletes the credit.
- **Critics:** they ran on data safety and on plain language. The script now stops on notes, runs once, handles the
  trash, and has `restore.js`. The 7 video recipes were checked against the text of each video. The Wellington had
  other ingredients than our text, so the text changed and it links to the written page. The ají de champiñones video
  lists no ingredients, so its text is general now.

## 2026-12-30 — Books, recipes as links, vegan label, easier questions

- New category Books with a type, new media types Recipe and E-book, and a vegan label with a proof link on every
  resource. The old category Recipes shows only while an item still has it, and nobody can add one.
- **Label rule:** `vegan` = it presents itself as vegan or is made for vegans. `vegan-friendly` = it only touches the
  subject or is useful. With a label, do not write it again in the description.
- **Question rule (owner):** a small situation that a person can reason from the text of the section. No laws, dates
  or technical facts. Texts are for every country; a text about one country needs `availableCountries`.
- `docs/seed/` still has the old shapes and texts: do not import it again.

**Order to go live:** backend, back office, app, data script. The old back office breaks on a `books` item and the old
app hides the books, so the script runs last. The new app reads both shapes. `restore.js` undoes the script. The script is `migrate.js` in
`Documents/Development/maplibera-backups/2026-12-30-books-labels-questions/` (test run by default, `--write` to write).

## 2026-12-29 — Delete forever, and a banner for old items

**Button.** Every item in the trash has "Delete forever" with a confirm step. This changes the decision of
2026-12-24. The server deletes the uploaded photos too, and keeps one that another item uses.

**Banner** (`features/old-items`). It shows after login when something the app does not show is 5 months
old or more. The policy allows 6. The date to count from (`shared/utils/hidden-since.ts`): a draft from its
creation, a paused item from the pause, a published item from its removal. The trash does not start the
time again for a draft or a paused item. An item with no date counts as old. A deletion that did not
finish shows too.

**Deploy.** Both live on 2026-12-29: backend revision `maplibera-backend-00019-j5k`, then the back office. To
go back: first the back office (Firebase console, Hosting, roll back), then `update-traffic` to
`maplibera-backend-00018-ldp`. With an old backend the button answers 404. No deletion ran on live data.

**Not covered.** Database backups, PC copies, and photos that were replaced in an earlier edit. The bucket
keeps a deleted photo for 7 more days (soft delete), not public.

**Tests.** The full suite can time out on this PC. `VITEST_MAX_WORKERS=4` prevents that.

## 2026-12-29 — The back office is online

- https://maplibera-backoffice.web.app (Firebase Hosting, static files). It changes live data: test with
  `npm run start:local`. The owner logged in there with success.
- Deploy: `firebase deploy --only hosting`. If it says "Failed to authenticate", unset
  `GOOGLE_APPLICATION_CREDENTIALS`: on the owner's PC it points to a file that is not in this folder.
- The live database has no professionals and no public figures (owner decision): a person goes in only with
  written consent. Do not import the old people files of `docs/seed/`. Invented people for local tests:
  `node docs/seed/test-people.cjs` (git-ignored, writes only to the emulator).

## 2026-12-29 — Automatic translation is off

- Two switches, both off: `autoTranslate` in `src/environments/` (forms) and `AUTO_TRANSLATE` in `.env` (server).
- Why: on a free Gemini key Google can read the texts, and profiles hold personal data. The code stays:
  turn both on only with a paid key. The privacy policy draft (mapagino repo) names Gemini: keep them in step.
- While off, a new language starts with the source text, to translate by hand.

## 2026-12-28 — Marks on form fields

- Required fields show `*`. Forms show no `(opcional)` text (owner decision, after a try with it).
- Fields with a default value (choice groups, publish date, media type) show no `*`.
- Rejected: new colors or colored field backgrounds.

## 2026-12-28 — Pictures that need no credit in the live database

- 12 live items now use a CC0 or public domain picture instead of one that needs credit.
- Backup from before the write: `Documents/Development/maplibera-backups/2026-12-26/before-new-pictures.json`.
- Then the credit pictures of 8 more items were removed (backup: `before-remove-pictures.json`, same folder).
- `docs/seed/` still has the old links: a new import brings them back.

## 2026-12-26 — Five more drafts in the live database

Two films or series, one person and two groups. They are
drafts `seed-<slug>`; compares of backups showed 5 new documents and no other change. The two groups waited
only for a picture, which is now optional. They came from `held-drafts-2026-12-24.json` in the backups folder:
do not import them again.
A lack of Spanish is not a reason to leave an item out. Earthlings links the official YouTube video; Spanish
exists only as automatic translation.

## 2026-12-26 — Pictures with no permission: items may have no picture

Owners gave no permission, so their picture links come out of the live data. There are no
placeholder files: the phone app draws an icon and text (queued in the app repo's `CLAUDE.md`).
Organizations and news may now be saved with no picture, here and in the backend.

**Write.** The script `apply.js` and the live backup are outside the repo, in
`Documents/Development/maplibera-backups/2026-12-26/` (they hold a private name). The backup is the
list to put a picture back. On 2026-12-26 it removed 116 links from 115
documents, 105 of them published; a second run found none. The put-back path had a test run only.
**Deploy.** Backend revision `maplibera-backend-00018-ldp` (2026-12-26) has this change. A read
with no App Check token and a write with no login answer 401, and the log had no errors. Signed-in reads from the phone app answered
200 and 304 (server log, checked 2026-12-28). To go back: `update-traffic` to `maplibera-backend-00017-xm2`.
The backoffice has no deploy: it runs on the local PC until the owner says otherwise.
A new import of `docs/seed/` brings the old links back.

**Not checked.** 18 section pictures in Storage are in no permission list.

## 2026-12-25 — Messages at the top, and status names in the interface language

The two older problems from the three-app test. All snackbars now show at the top (`app.config.ts`): at the bottom they
covered Save and Cancel of the side panel on a narrow window. A global default, so no call site can forget it. Status
chips on the six cards use `statusLabels`, moved from `trash` to the top level of the translations. Covered by specs;
not looked at on screen.

## 2026-12-25 — The three apps tested together on one PC, before the deploy

Back office, local backend (Firebase emulators) and the app on `Pixel_7`, with test data only. Passed: translated
specialties, coaching areas, certifications and captions; a section for Peru only; a `multiple` quiz with answer
pictures (`single` was not seen with pictures); old records without the new fields (open, save, show). On save, an old
record only gains `descriptions.es`, an empty `staleLanguages` and a new `updatedAt`. Adding English to an old record
is covered by unit specs only.

**One fix.** Escape in the country search closed the whole drawer and lost the typed text (`country-select.ts`).

**Not fixed, older than this work.** On a narrow window the "translation failed" message covers Save and Cancel. The
status chip says "published" in the Spanish interface.

**Set up for the next test.** The emulators need Java 25. Start Metro on port 8091 with
`NODE_OPTIONS=--dns-result-order=ipv4first`, and run `adb reverse tcp:9199 tcp:9199` for the pictures.

## 2026-12-24 — Second round of content: 35 new drafts in the live database

**A second rule for a person.** Besides the rule below: no controversy, and in doubt the person stays out. So a
person can have perfect vegan proof and still be left out. The rule names
only people.

**An organization needs an image.** The backend refuses one with an empty gallery. The other types accept it.

**Anime has no type of its own.** It uses `series` or `movie`, and the text says that it is anime.

**Import.** All 35 are drafts with the id `seed-<slug>`. A compare with a backup from just before the write showed 149
old items unchanged and still 6 published items. `meta` is not in the database: read it in the seed file before you publish.

**Follow-ups.** No new creator, no celebrity and no Peruvian nutritionist passed. No license number was checked in a register.

## 2026-12-24 — Backend deployed and the 41 drafts are in the live database

**Deploy.** Cloud Run revision `maplibera-backend-00015-gkd` has the same source as backend commit `4eb177a`
(public figures, games, certifications). To go back: `gcloud run services update-traffic maplibera-backend
--to-revisions=maplibera-backend-00014-hl7=100 --project=maplibera --region=us-central1`. This pins the traffic, so use
`--to-latest` after the next good deploy. While the old revision runs, do not edit a game: it answers 500.

**Old link removed.** The tag `strict` gave a public URL to a revision from October, from before the trash and the
rule that gives drafts only to admins.

**A 401 proves nothing.** The login check runs before the routes, so an unknown path also answers 401. To prove a
deploy, compare the uploaded source with the commit and read a 200 from a signed-in session.

**Import.** All 41 are drafts with the id `seed-<slug>`. A compare with a backup from just before the write showed
108 old items unchanged and still 6 published items.

**Follow-ups.** The import removes `meta`, so the database does not show that image permissions are open. Before an
item is published, check `meta.imageRightsToConfirm` in its seed file (26 of the 41 have it).
No signed-in `GET /version` was seen on the new revision yet: open the phone app once and look for a 200 in the log.
Backend commit `4eb177a` is not in `master`, so a deploy from there removes the new types from the API.

## 2026-12-24 — Draft content for public figures, organizations and games, and AXE fixes

**Content.** 41 new drafts in `docs/seed/` (public figures, organizations, games, books, podcasts, one news
item, one guide section, health professionals). They were imported to the emulator only, never to the live
database. The health professionals file is ignored by git on purpose, because this repository is public.

**The rule for a person.** Own words, in a dated source, that name the animals as the reason. If the key
sentence is the journalist's, or the animals are only a side reason, the person stays out. `sourceUrl` is the page
that gives the reason, even when a newer page only confirms "vegan". That is why some dates are old.

**AXE.** The lists hid errors while they were empty, and so did the forms: check both with real items.
`MarkdownEditor` and `StringListEditor` now take a `label`, because a `<label>` next to them does not reach
their fields. The page has one `<main>`, and a language tag is now two buttons, not a button in a button.
`aria-hidden-focus` on `.cdk-focus-trap-anchor` can still appear with an open drawer: it comes from the
CDK, and the Tab key returns to the form.

**Reorder with the keyboard.** The resource and professional cards now have the same move buttons as the other
lists. A row that changes its place in the DOM loses the focus, so all five lists use `rememberFocus`. The row
labels promised keys that no code handled; they now only say that a row can be dragged.

**Follow-ups.** No proven event in Peru, nutritionist or
dentist was found. Image permissions are not confirmed (see `meta`).

## 2026-12-24 — Trash with restore, and the vegan content is in the live database

**Trash.** The backend moves a removed item to a second collection, so no list needs a filter. Here,
`TrashBin` (`shared/utils/trash-bin.ts`) holds the trash of one feature and gives a restored item back
to its service. There is no "delete forever" on purpose. A restore needs a free slug (409).

**Import.** The `docs/seed/vegan-*.json` files were imported once, by a local script that is not in the
repo. New items are drafts with the id `seed-<slug>`. Published items were not touched, so the English
text and the question that the seed has for `que-es-el-veganismo` are not live. Past 2026 events are
in the trash.

**Follow-ups.** Before an item is published: confirm image permissions and license numbers (see `meta`
in the seed files).

## 2026-12-23 — Vegan seed content for Peru and the world, and past events

**What counts as vegan here.** Veganism is an ethical position against the use of animals (food,
clothes, cosmetics, tests, shows). A plant-based diet is only one part of it, so the two words are never
synonyms in the content. Films that do not call themselves vegan say so in their text.

**Past events are derived, never written.** `isPastEvent` compares `eventDate` with the local day
(`TODAY` token). The card shows a badge and blocks Publish; Pause still works. Nothing changes the saved
status by itself, because the dev environment uses the live API. `eventDate` is a start date with no end
date, so an event of several days counts as past from its second day.

**Seed files.** `docs/seed/*.json` is not imported by any script. `meta` (sources, image credits, doubts)
is for editors only and must be removed before an import.

**Follow-ups.** The backend must accept `movie`, `series`, `cartoon` and `videoUrl` for multimedia before
those items can be saved. Image permissions and license numbers in the official registers are not
confirmed.

## 2026-12-22 — Component shapes aligned with the Mapagino web

The colors already came from the Mapagino tokens, but the shapes did not, so the app still looked like
stock Material. The reference is `tokens.css` and `style.css` in the `mapagino` web repo.

**Where to change things.** Material parts (buttons, toggles, fields, dialogs, drawers) are set with the
`mat.*-overrides` mixins in `src/material-theme.scss`; the old `--mdc-*` variables had no effect in
Material 21. Shared shapes are the `headline`, `panel-card`, `icon-chip` and `nav-pill` utilities in
`src/styles.css`. Anton has one weight, so a font-weight utility on a headline gives fake bold.

**Deliberately different from the web.** Card titles stay in Roboto with normal case, because editors
must see the real capitals. The dark theme of the web is not ported.

## 2026-08-29 — Firebase Auth, token interceptor, and a real production backend URL

The starting request was "replace localStorage with HTTP calls". That part was already done in
`f8b88ac` (PR #15) — but `README.md` and `CLAUDE_CONTEXT.md` still claimed otherwise, which is what
made the premise look true. Both are corrected now. The work that actually remained was the other
half of "integrated": nothing pointed at the deployed backend, and nothing authenticated.

**Why the base URL needed a token.** `/backend` only ever resolved through `proxy.conf.json`, so a
production build emitted requests nobody served. Rather than hardcode an origin, the root of every
backend URL is now `API_BASE_URL`, fed by `src/environments/` and swapped at build time by
`fileReplacements`. Because the dev environment keeps `/backend`, all five service specs kept
passing untouched — a deliberate check that the seam was in the right place.

**Why Firebase sits behind an interface.** `firebase/auth` is used in exactly one file
(`core/auth/firebase-auth-client.browser.ts`), behind the `FirebaseAuthClient` interface. This keeps
the SSR path from calling into a browser-only SDK, and it means the specs use a plain fake
(`core/auth/testing/`) in the same style as the existing `fake-*-service` doubles, instead of
depending on Vitest module mocking working under the Angular unit-test builder.

**Why a guard rather than reworking the services.** All five services `refresh()` in their
constructor. With auth that would fire unauthenticated. `authGuard` awaits `AuthService.whenReady()`
before activating any data route, so a service is only ever constructed once Firebase has resolved
the session — no token race, and zero changes to the five services' lifecycle. Awaiting readiness is
also what stops a hard refresh from bouncing a signed-in user to `/login`.

**Two consequences worth knowing.** SSR routes moved from `RenderMode.Prerender` to
`RenderMode.Client`: there is no session and no token on the server, so prerendering could only
produce an empty shell or unauthenticated fetches. And the initial bundle grew ~120 kB from the
Firebase SDK, so the `initial` budget warning went from 500 kB to 700 kB — the SDK is on the critical
path because the guard needs it before the first navigation, so lazy-loading it would buy nothing.

**Follow-up:** the backend does not verify the token yet. The frontend already sends it and already
treats a 401 as "refresh once, then sign out". The contract `maplibera-backend` needs to implement is
written down in the README under *What the backend must implement*. The environment files also still
carry placeholder values (`BACKEND_BASE_URL`, `FIREBASE_API_KEY`, …).

**Update 2026-10-01.** The backend now enforces auth (writes need `role: 'admin'`), so a `403` means
"not an admin", not "expired token": it is no longer retried, the user gets a snackbar instead. `429`
shows the `Retry-After` wait. Both environments point at the Cloud Run backend; `apiKey`/`appId` stay
placeholders because the `maplibera` project had no Firebase web app yet. The backend's CORS config
has no `exposedHeaders`, so the browser cannot read `Retry-After` until it adds it — the UI falls
back to a generic "wait a moment" message.

## 2026-08-24 — `WORK_LOG.md` added, alongside the existing resume/hook mechanism

This repo already had a mature automated continuity system —
[`.claude-resume.md`](../.claude-resume.md) + [`CLAUDE_CONTEXT.md`](../CLAUDE_CONTEXT.md),
regenerated on every commit via `.hooks/update-context.js` + `.husky/post-commit`, auto-injected into
every new session via the `SessionStart` hook in `.claude/settings.json` — but nothing that
accumulates *history*: those two files regenerate in place each commit, so they only ever describe
the latest one. This file fills that specific gap; it doesn't replace the resume mechanism, which
keeps working exactly as before. The same mechanism was ported from this repo into the sibling
`maplibera-backend` and `maplibera` repos, which conversely already had a `WORK_LOG.md` but no
automated resume file — all three repos now have both.

**Deliberately not backfilled with reconstructed history** for the ~10 commits already in this repo
before this entry (`feat(agents): add project subagents and accessibility skill` through
`fix: send undefined instead of empty string for optional videoUrl`, PRs #14–#22) — only the commit
*subjects* are available from `git log`, not the actual reasoning behind each decision, and inventing
a "why" narrative without real evidence would defeat this file's purpose. For anything before this
entry, check `git log` and the linked GitHub PRs directly — this repo's commits are already
consistently PR-numbered and reasonably descriptive.
