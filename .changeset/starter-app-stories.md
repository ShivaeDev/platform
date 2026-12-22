---
"@shivaedev/create-app": minor
"@shivaedev/test-kits": minor
"@shivaedev/skills": patch
---

### Added

- `unreadableColors(css, accents)` from `@shivaedev/test-kits/theme/unreadableColors.ts` lists the text colors and focus rings of an app's light and dark theme that miss WCAG AA contrast.

### Changed

- A new app starts with about one story for each thing a person does in it, such as resetting a password, deleting an account or editing a note on two devices, instead of stories that prove Platform again. The packages prove their own behavior, so an app may delete the starter stories it kept about them.
- `create-app update` deletes a removed starter story or kit that the app still has unchanged. One that the app changed stays with its contents as a Git modify/delete conflict: keep it with `git add -- <path>` or delete it with `git rm -- <path>`. A story of your own that imports a deleted kit no longer typechecks, and the update reports it: `git checkout HEAD -- <path>` brings the kit back.
- The story-testing skill names `layerLiveMemoryProtocol` as the fake host that confirms commands on live queries.
