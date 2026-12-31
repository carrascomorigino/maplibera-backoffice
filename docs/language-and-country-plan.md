# Language and country rules: request and state (2026-12-31)

Nothing here is built yet. Apps: this back office, `NodeJS/maplibera-backend`, `React Native/maplibera`.

## What the owner asked

1. **Resources:** each language of a resource needs its own link in that language. With no link in a language, the resource
   does not show in that language.
2. **Language picker of the phone app:** move it from Settings to the header, always visible. It is an avatar icon with the two
   letters of the locale. A change updates the lists. The first language is the one of the device. If the app does not have
   it, English.
3. **Translations:** add the missing ones for events and guides.
4. **Organizations:** also add the missing translations. The list shows the country of the user and the international ones. If
   the country has none, only the international ones. The country picker is in Settings.
5. **Onboarding:** a new screen where the user must select the country before they continue.

## Facts found

- A resource has one `externalUrl` for all languages (`resource.schema.ts` of the backend, `resource.model.ts` here). Rule 1
  needs a link for each language, or a rule for old items.
- The phone app shows English, then another language, when the selected language has no text
  (`src/domain/entities/ContentLanguage.ts`). Rule 1 needs this to stop for resources.
- Country code that exists in the phone app: `deviceCountryCode.ts`, `Availability.ts`, `PreferencesProvider.tsx`.
- The backend and phone repositories have uncommitted changes from other work. Look at them before a new branch.

## The 11 works (texts approved by the owner on 2026-12-31, NOT in the app)

They wait for rule 1. Folder: `Documents/Development/maplibera-backups/2026-12-31-twelve-works/` (`content.js`, `add.js`,
`restore.js`, `emulator-test.js`). The live dry run and the backend schema check had no errors. The emulator test did not run.
`add.js` writes one link for both languages, so change it first.

| Work | Spanish link | English link |
|---|---|---|
| Ethicall, The Cove, The Game Changers, Chicken Run, 73 Cows | none found | in `content.js` |
| Seaspiracy | netflix.com/title/81014008 (Spanish audio) | the same |
| Peaceable Kingdom | tribeofheart.org/sr/pkj_spanish.htm | peaceablekingdomfilm.org |
| Lucha animal | in `content.js` | none (Spanish book) |
| How to Argue With a Meat Eater | none found | in `content.js` |
| Los derechos de los animales | catarata.org (out of print) | gutenberg.org/ebooks/64498 |
| El ingenio de los peces | planetadelibros.com | academic.macmillan.com (the link of the label list) |

Tauromaquia is left out: the full film was not found online. Hard content is not confirmed for Ethicall, The Game Changers,
Lucha animal, How to Argue and Los derechos.
