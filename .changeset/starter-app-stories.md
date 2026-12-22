---
"@shivaedev/create-app": minor
"@shivaedev/test-kits": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-kits`: `unreadableColors(css, accents)` from `@shivaedev/test-kits/theme/unreadableColors.ts` lists the text colors and focus rings of an app's light and dark theme that miss WCAG AA contrast.

### Changed

- `@shivaedev/create-app`: A new app starts with about one story for each thing a person does in it, such as resetting a password, deleting an account or editing a note on two devices, instead of stories that prove Platform again. The packages prove their own behavior, so an app may delete the starter stories it kept about them.
- `@shivaedev/skills`: The story-testing skill names `layerLiveMemoryProtocol` as the fake host that confirms commands on live queries.

### Breaking

- `@shivaedev/create-app`: The starter loses `LabelledSwitch`, `CodePreview` and the `code-added` color, which none of its screens used. An app that uses one keeps it when it updates: `git checkout HEAD -- src/client/LabelledSwitch.tsx` brings the file back.
- `@shivaedev/create-app`: `create-app update` deletes a removed starter story or kit that the app still has unchanged. One that the app changed stays with its contents as a Git modify/delete conflict: keep it with `git add -- <path>` or delete it with `git rm -- <path>`. A story that you wrote or kept and that imports a deleted kit no longer typechecks, and the update names it: `git checkout HEAD -- <path>` brings the kit back.
