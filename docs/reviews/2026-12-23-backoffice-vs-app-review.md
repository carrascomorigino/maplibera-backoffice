# Back office review: is it good for what the maplibera app shows?

2026-12-23. A review only: no code was changed. Two critics checked the draft. The screens were then opened with live data. Nothing was saved, published, paused, reordered or deleted.

- BO = this repo.
- APP = `C:/Users/Gino/Documents/Development/React Native/maplibera`. Read as it is on disk, with its uncommitted changes.
- API = `C:/Users/Gino/Documents/Development/NodeJS/maplibera-backend`.

F1 and F2 were run: the APP's real `SyncContent` and repositories, against a simulated server and a simulated image cache. All other findings come from reading the code.

## Verdict

The editor is a good base. It has drafts, four languages, stale-translation flags, form validation and admin-only writes. The path to the phone is not ready: what the editor sets does not always reach the app user.

- F1 is an API fault.
- F2, F3 and F6 are APP faults.
- M1 and M3 are BO and API faults.
- F4 is a scope gap, not a fault.

## What to fix, in order (with live data)

1. **F1.** Pause, delete and reorder can fail to reach phones. 6 guide sections are published now, so this can happen today. API only, no app release. **Fix this first.**
2. **F6.** 3 of the 6 published sections use bold text, so the phone shows `**` today. 1 section has a video that the phone never shows.
3. **M3.** A failed translation can save Spanish as another language. All 6 sections are only in Spanish, so translation work is still to come.
4. **F7 and F2, before the first news item is published.** All 8 event dates are in the past. F2 does no harm on phones that never synced news, while no news is published.

F3 does no harm today: no section and no news item uses the country setting.

## Top problems in the code

**F1. Pause, delete and reorder can fail to reach phones.** The API version is the newest `updatedAt` of the published items (API `src/modules/version/version.service.ts:12-35`). The APP refreshes only when that value changes (APP `src/domain/usecases/SyncContent.ts`). Reorder (guide only) writes `order` and not `updatedAt`. Pause or delete of an item that is not the newest leaves the value the same. These changes stay off the phone until a later publish or edit in the same module. In the run, the phone kept a paused item, a deleted item and the old order.
Fix: `/version` returns a hash of `id`, `order` and `updatedAt` of the published list. It needs no change to the write paths and no new app release, because the APP only compares the string. Old phones then resync once. The version has its own cache that writes do not clear, so a change arrives after a short delay.
An empty list must still return `null`, as today. If not, the news sync runs with no items and deletes all guide images (there is no early return in `ImageCache.syncImagesFor`).
The fix does not cover: sync runs only at app start, and a failed image download is not retried (see F2 and "Other problems").
Warning: the forced resync runs both modules, so F2 removes guide images again on current app builds.

**F3. The guide country setting does nothing.** APP `src/data/mappers/SectionMapper.ts:16-27` drops `availableCountries`, `GetGuideSections` has no filter, and the API list does not filter. News does filter.
Fix: DTO mapper, DB column, insert, filter (list and detail), and a reset of the saved sync version.

**F6. The guide shows raw Markdown, and no quiz or video.** APP `src/presentation/screens/guide/SectionDetailScreen.tsx:49` prints the description as plain text. Readers see `**` and `##` when the editor used formatting. The BO has a Markdown preview, so the editor does not see the problem. No live section has a quiz today, so the quiz part does no harm yet.

**F7. Events have no structured place, city, start time or end date.** The title or subtitle sometimes carries them. The seed file also puts hours, address and two- or three-day ranges in the description, which the APP does not show. The APP also shows past events, sorts by published date and prints the raw date. Every user sees this.

**M3. A failed AI translation can publish the source language.** When the suggestion fails, the form fills with the source text (BO `news-form-drawer.ts:320-345`; the guide form does the same at `section-form-drawer.ts:386-399`, critic only). A small notice shows, but Save accepts it with no flag. Spanish can go live as French.

**M1. Stale flags also go to the original language.** Each changed save of an existing translation flags all other languages again, the original included (API `src/shared/translations.ts:16-36`). Edit ES, then fix EN: ES now says "update from EN". Picking a flagged language opens the form to update from that source, so a back-translation can replace the original.

**M2. The APP shows outdated translations as current.** It returns the selected language if it exists, and uses the stale flag only when it is missing (APP `src/domain/entities/ContentLanguage.ts:13-25`). A fact fixed in ES stays wrong for the other readers.

**F2. Guide and news delete each other's offline images.** Both use one folder, and each sync deletes the files that are not in its own list (APP `src/data/local/ImageCache.ts:39-47`). In the run, all guide images were gone after the first sync. The APP falls back to the remote URL, so the harm is mainly offline.
Fix: one folder per module, and a reset of the saved sync version so phones download again.

## Other problems

**F5. Most of a news item is never shown.** The card shows the first image, event date, title and subtitle (APP `src/presentation/screens/home/NewsEventCard.tsx`). Description, source links, video, published date and images 2-3 are not shown. There is no detail screen.

**M4. Text waits for all images.** The APP downloads each image, one at a time, before it saves any text (`NewsRepositoryImpl.ts`, `SectionRepositoryImpl.ts`). News also waits for the guide. A first install shows nothing until the end.

**F10. Editing is risky.** Save on a published item is live at once (on the phone at the next app start). There is no preview of the APP look, only a Markdown preview of the description. Closing the drawer loses edits with no warning. A future published date does not schedule, and the item sorts to the top.

**F11. The editor accepts AI text without seeing all of it.** For news, the suggestion panel shows only the title, but the button also replaces subtitle and description (BO `news-form-drawer.html:100-115`, `news-form-drawer.ts:264-277`). The text is not stored until Save. The guide quiz panel shows only the question text. Guide title and description have full previews.

**M5. Two editors, or an old tab, overwrite each other with no warning.** The API reads, changes and writes with no revision check. A save sends all images and countries.

**M6. A save can half succeed.** News save is two requests (`news-form-drawer.ts:425-433`): shared fields can go live while the translation fails. A new item whose create works but publish fails cannot be retried (critic only).

**M7. Two guide sections can get the same order.** A new section gets `order = count()` (API `section.service.ts:103`), so this happens after a delete.

**F12. Dev and security.** The dev environment points at the live API (BO `src/environments/environment.ts`), so manual edits in the local app change live content. `/api/translate` has no login check and no rate limit (BO `src/server/register-translate-route.ts:8`). Public reach of that route was not checked.

**F13. Heavy images.** Uploads can be up to 2 MB each, three per item, with no resize. Pasted image URLs have no size check. The APP downloads them all on sync, and again because of F2.

**F14. Small things.** No text search in the lists. The status badge shows English words in the Spanish UI.

## Scope gap (before new APP screens)

**F4. Three of the five BO modules have no APP screen.** Resources, Organizations and Professionals show "coming soon" (APP `src/presentation/screens/placeholders/`). The APP syncs only guide and news.

**F8. City scope has no country.** The form clears the country when the scope is "city" (BO `organization-form-drawer.ts:169-177` and `425-426`; `professional-form-drawer.ts:198-205` and `467-468`). The API would accept both. A city name alone is ambiguous.

**F9. Some text is not per language.** Image descriptions, `medicalSpecialty`, `dietarySpecialties`, `certifications`, `coachingAreas`. Today only the image descriptions affect app users.

## Claims from one critic, not re-checked

- M8. Editing or translating a title rewrites the shared slug.
- M9. The translate prompt may translate fixed values in quizzes (for example `yes-no`), and the API would then reject the save.
- M10. A sync failure is only logged, so a first install looks like "no content".
- A failed image download is swallowed and the version is still saved, so there is no retry (both critics).

## Screen notes

Opened at `http://localhost:4200` in a narrow window (about 730 px).

**Live data**
- Guide: 6 sections, all published, Spanish only. The app offers four languages, so other readers get Spanish.
- News: 12 items, all drafts, Spanish and English. The phone gets no news now.
- Organizations and professionals: one test item each ("hey", "lol"), both drafts. Resources: empty.

**Good**
- Save is off until the form is valid. Save and Cancel stay in view.
- Character counters and a Markdown preview work. Images have descriptions.
- New items can stay drafts. Removing a language asks first.
- Guide and organization cards have move buttons, so reorder does not need drag.

**Problems seen**
- S1. Publish and Pause are one click with no confirmation, and the change is live (guide and news; also read in the code).
- S2. News has no filter by status, only by type. There is no search.
- S3. Translate (guide, English): the translate server was not running here (port 4000). The "English" form showed the Spanish text and Save was on. Only a notice said so, and it covered Save and Cancel until dismissed. This shows M3.
- S4. New guide form: a click outside closed it and the typed title was lost, with no warning. This shows F10.
- S5. The form is long and narrow. Long titles are cut, the description box shows few lines, and image fields show long storage links.
- S6. Status badges say "published" and "draft" in the Spanish UI (F14).
- S7. Events have a date only: no time and no place field (F7).

**Tasks tried**
- Create: opened the new guide and organization forms, not saved.
- Edit: opened one guide section and one news item, closed with Cancel.
- Translate: tried once, see S3.
- Reorder: looked at the controls only. It writes live data.

**Not tried:** saving, image upload, quiz fields, the professional and resource forms, phone width, keyboard use.

## Suggested order

1. F1 (API only). The forced resync makes F2 run again, but F2 does no harm on phones that never synced news, while no news is published.
2. F6, in the next app release, with F2 in the same release.
3. M3, then M1 and M2, before translation work starts. Add S1 (a confirmation) here, it is small.
4. F7 (dates and past events) and F5, before news is published.
5. F3, F8 and F9, before countries or the new app screens are used.
6. The rest.

## Not checked

- Live settings: App Check, cache server, rate limits, release build.
- Whether unchanged saves can be flagged as changed because of key order.
- The phone app on a device.
