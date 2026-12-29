# Queued: "Delete forever" button in the trash

Not started. The owner starts it in its own session. When it is done, delete this file and its line in
`.claude/CLAUDE.md`.

**Goal:** a "Delete forever" button in the trash of all six content types. The backend is in
`Documents/Development/NodeJS/maplibera-backend`.

**Done means**
- In the trash dialog, each item has "Delete forever" with a confirm step that says it cannot be undone.
- The backend deletes the item from the trash collection and its uploaded photos from the storage bucket.
  It works only on items in the trash, and only for an admin.
- Tested with invented data on the PC (`node docs/seed/test-people.cjs`).

**Also: a reminder for old data** (owner request of 2026-12-29)
- The privacy policy says that drafts, paused entries, deleted entries and copies are kept 6 months at
  most.
- When the back office loads, show a banner if such items are 5 months old or more. It lets the owner open
  them and delete them forever. Nothing is deleted without a confirm step.
- First check that each draft, paused entry and trash item has a date to count from.
- The banner does not cover database backups or PC copies. The owner still deletes those by hand.

**Decisions**
- `WORK_LOG.md` says there is no "delete forever" on purpose. The owner changed this on 2026-12-29: a person
  can ask for a real deletion of their data. All six types get it, because the others can also hold
  personal data.
- Ask the owner before each deploy. Deploy the backend first, then the back office.

**Data safety**
- Never test the deletion on live data.
- Delete only photos in our own bucket. Pictures can also be links to other sites.
- Before a photo is deleted, check that no other item uses the same address, in the main and the trash
  collections.
- Decide what happens if the photo deletion fails, so no photo stays behind without notice.

**Start files**
- Backend: `src/shared/trash-routes.ts`, `src/lib/trash.ts`, `src/lib/storage.ts`, and the service and
  repository of each module in `src/modules`.
- Back office: `src/app/shared/components/trash-dialog`, `src/app/shared/utils/trash-bin.ts`,
  `src/app/shared/testing/fake-trash.ts`, and the six feature services.
- Deploy: `docs/DEPLOY.md` (backend); "The back office is online" in `.claude/WORK_LOG.md` (back office).
