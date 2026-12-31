---
"@shivaedev/client": minor
"@shivaedev/form": minor
"@shivaedev/identity": patch
"@shivaedev/react": minor
"@shivaedev/test-kits": minor
"@shivaedev/test-story": patch
---

### Breaking

- `@shivaedev/react`: `COMPUTER` moved from `client/useComputer.ts` to `@shivaedev/client/computer.ts`. `useComputer` stays where it is.

### Added

- `@shivaedev/client`: On Effect UI, `shell` gets the route of the page as its third argument, and `atComputer` tells a component whether it is shown in a wide window with a mouse.
- `@shivaedev/client`: On Effect UI, `marketing` pages and the pages for visitors are written as finished HTML by the build with `prerenderApp`, and `visitorsSee` gives one address a page of its own for visitors. `Theme` holds the choice of light or dark.
- `@shivaedev/form`: On Effect UI, the address that a visitor typed to sign in stands in the form for a forgotten password.
- `@shivaedev/test-kits`: `openedApp` from `ui/openedApp.ts` opens a whole app on Effect UI in a story, against a running host.

### Fixed

- `@shivaedev/client`: On Effect UI, a visitor who opens sign-in sees it at once, not only when the app knows that nobody is signed in.
- `@shivaedev/client`: `openApp` compiles for an app whose components move to another page with `Router.push`.
- `@shivaedev/form`: On Effect UI, a form on a page that the build wrote is taken over when the app starts, a person who signs in within half a second after somebody else saves their own answer, and the words after a refused save no longer end in two periods.
- `@shivaedev/identity`: A form for `signIn` says at the password that the address or the password is wrong, so an app no longer places that sentence itself.
- `@shivaedev/identity`: Sign-in, sign-up and the forgotten password say beside the field that an address, a name or a password is missing, before anything is sent.
- `@shivaedev/client`: On Effect UI, a page no longer stays blank when the window changes at the very moment the page opens.
- `@shivaedev/test-story`: The requests of an app that noted the address of its page while its modules loaded reach the host of the story.
