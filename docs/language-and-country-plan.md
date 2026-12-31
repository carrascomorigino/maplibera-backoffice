# Language and country rules: request and state (2026-12-31)

The 5 rules are built and tested, in the branches `claude/add-links-per-language` (here and in the backend) and
`claude/add-language-and-country-choice` (phone app). Nothing is live yet. Apps: this back office, `NodeJS/maplibera-backend`, `React Native/maplibera`.

## What the owner asked

1. **Resources:** a resource shows in a language only if a person can use it in that language. Each language has its own link:
   to the edition or version in that language when there is one, or the same link when it serves both (audio, subtitles, a
   page that the browser can translate). The rule for each type is in `.claude/CLAUDE.md` ("Which languages a resource shows in").
2. **Language picker of the phone app:** move it from Settings to the header, always visible. It is an avatar icon with the two
   letters of the locale. A change updates the lists. The first language is the one of the device. If the app does not have
   it, English.
   French and Portuguese leave the phone app until their resources are ready (owner, 2026-12-31).
3. **Translations:** add the missing ones for events and guides.
4. **Organizations:** also add the missing translations. The list shows the country of the user and the international ones. If
   the country has none, only the international ones. The country picker is in Settings.
5. **Onboarding:** a new screen where the user must select the country before they continue.

Also asked while building: the number of each type of resource is a badge on its icon, and the Resources tab has a filter by category.

## Facts found before the work

- A resource has one `externalUrl` for all languages (`resource.schema.ts` of the backend, `resource.model.ts` here). Rule 1
  needs a link for each language, or a rule for old items.
- The phone app shows English, then another language, when the selected language has no text
  (`src/domain/entities/ContentLanguage.ts`). Rule 1 needs this to stop for resources.
- Country code that exists in the phone app: `deviceCountryCode.ts`, `Availability.ts`, `PreferencesProvider.tsx`.
- The backend and phone repositories have uncommitted changes from other work. Look at them before a new branch.

## The 11 works (texts approved by the owner on 2026-12-31, NOT in the app)

The final list, with the links of each language, is in [language-links-2026-12-31.md](language-links-2026-12-31.md). It also says which live
resources disappear in Spanish or in English. The script is in `Documents/Development/maplibera-backups/2026-12-31-language-links/`
(`apply.js`, `restore.js`). It was tested on the emulator with a copy of the live data, and undone with no loss.

Order to go live, with every back office tab closed:

1. `git fetch` in the backend and the phone app: another session can have written their work logs. Then commit and merge.
2. Backend.
3. In the folder of the backend: `apply.js languages guide captions works --write`. Add `--sure-only` to leave the items with a doubt as they
   are. Then wait 5 minutes, or run the Redis `DEL` of the backend work log: a list from before could write old links back.
4. Back office, then the phone app.

Known and accepted: an old back office tab cannot change a link any more, and does not say so. `restore.js` also undoes a later reorder.
Not decided: does the automatic translation of YouTube count as subtitles?

Tauromaquia is left out: the full film was not found online. Hard content is not confirmed for Ethicall, The Game Changers,
Lucha animal, How to Argue and Los derechos.

## Next, after the 11 works

The owner picks the next group from the 156 "clear" works that are left in `docs/media-labels-2026-12-31.md`.
