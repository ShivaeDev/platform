---
"@shivaedev/admin": minor
"@shivaedev/build": minor
"@shivaedev/client": minor
"@shivaedev/create-app": minor
"@shivaedev/feedback": minor
"@shivaedev/form": minor
"@shivaedev/mcp": minor
"@shivaedev/native": minor
"@shivaedev/photos": minor
"@shivaedev/platform": minor
"@shivaedev/quality": minor
"@shivaedev/server": minor
"@shivaedev/skills": patch
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/platform`: Platform draws every screen with Effect UI, and `@shivaedev/react` is gone. An app that still draws with React stays on the versions it has, which remain on npm, until its screens have moved. Then it removes `@shivaedev/react`, `react`, `react-dom`, `@effect/atom-react`, `@tanstack/react-router`, `@types/react` and `@types/react-dom` from its `package.json` and its workspace file, and deletes every `.tsx` file.
- `@shivaedev/platform`: `@shivaedev/site` is gone. An app that imports `@shivaedev/site/site.css` writes those rules into its own stylesheet and removes the package from its `package.json`.
- `@shivaedev/admin`: `client/adminApp.ts`, `client/screenPage.ts` and the other React pieces under `client` are gone. The area comes with `withAdmin`. `tailwind.css` no longer has the variants `data-horizontal:` and `data-vertical:`; write `data-[orientation=horizontal]:`.
- `@shivaedev/build`: `shivaedev-build generate` no longer writes `src/generated/client/modules.ts` and `src/generated/client/adminScreens.ts`. Delete what still imports them.
- `@shivaedev/client`: these files served only React and are gone: `AccountCommands.ts`, `AtomServices.ts`, `adapters/rereadFailedQuery.ts`, `boundOperation.ts`, `offlineProtocol.ts`, `pageAnnouncer.ts`, `queriesFailedWith.ts`, `sessionRecheck.ts` and `signInSearch.ts`.
- `@shivaedev/create-app`: `create-app update` stops at an app that has `src/client/main.tsx` and changes nothing. Move its screens to Effect UI with the packages it has, delete that file, and update then.
- `@shivaedev/feedback`: `client/FeedbackButton.ts`, `client/feedbackModule.ts` and the other React pieces are gone. Use `feedbackPart`.
- `@shivaedev/form`: what stood directly under `src` for forms with React is gone, such as `form.ts`, `react.ts` and `useFieldAt.ts`. Forms come from `ui/form.ts` and `ui/formFor.ts`. `numberFromInput.ts` is called `NumberFromInput.ts`.
- `@shivaedev/mcp`: `client/consentPage.ts`, `client/connectedAppsPage.ts` and the React views are gone. The pages come from `client/ui`.
- `@shivaedev/native`: `client/NotificationRow.ts`, `client/NotificationSection.ts`, `client/NotificationSettingsRow.ts`, `client/TabBar.ts`, `client/phonesModule.ts` and `client/useNotificationOffer.ts` are gone, and so is `askForPush` of `client/pushPermission.ts`. What stands under `client/ui` takes their place.
- `@shivaedev/photos`: `client/Photo.ts`, `client/PhotoInput.ts` and `client/usePhotos.ts` are gone. What stands under `client/ui` takes their place.
- `@shivaedev/server`: a prerendered page's address names its parameters as `:code`. The form `$code` is no longer understood.
- `@shivaedev/test-kits`: `installedPhone` takes no `client`. Give it `start`, a function that answers a Layer which opens the app. `react/adapters/openedApp.ts` is gone; `openedApp` comes from `ui/openedApp.ts`.
- `@shivaedev/test-story`: `client/reactAct.ts`, `client/adapters/react.ts`, `client/adapters/reactRoot.ts` and `inServerRender` of `server/domDocument.ts` are gone. Run what stood inside them without them.

### Quality rules

- `@shivaedev/quality`: `screens/effect-ui` refuses every `.tsx` and `.jsx` file and every import of `react` and `react-dom`.
- `@shivaedev/quality`: The rules about React code are gone: `react/jsx-conditionals`, the check of handler names, and Biome's rules for hooks and components. `tsconfig/app.json` sets no `jsx` and no types of React.

### Fixed

- `@shivaedev/client`: Somebody who sets a new password is no longer sent to sign in when the server refuses the page's old session more than once before the new one arrives.
- `@shivaedev/client`: The `onConnect` of an app also runs in its stories. Until now a test kit that listened for the connection took its place, so what the app does there was never tried.
- `@shivaedev/client`: When the picture for shared links breaks while the app is built, the build stops and says why. Until now it left an empty picture, or stopped without a reason.
