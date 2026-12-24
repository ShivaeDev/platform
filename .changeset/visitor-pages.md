---
"@shivaedev/react": minor
"@shivaedev/build": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/react`: Pages with `staticData: { signedOut: true }`, such as sign-up and sign-in, are written as HTML by the build and show before the app has started. What a visitor types stays when the app starts.
- `@shivaedev/build`: Pages for visitors are written beside the marketing pages, without an entry in `sitemap.xml`. An invitation opens with the page to sign up.
- `@shivaedev/server`: Pages for visitors and invitations go to visitors as the build wrote them, and somebody who is signed in gets the app at the same address.

### Breaking

- `@shivaedev/react`: A visitor who opens a route with `invitation: true` goes to `/sign-up` instead of `/sign-in`, if the app has that route. Let `/sign-up` keep `returnTo` in its search, as `/sign-in` does. A component of a page for visitors now also renders in the build, and so does its `validateSearch`: read `window` only in an effect or an event, and give `returnPath` `hostOrigin()` as its page.
- `@shivaedev/build`: Update it together with `@shivaedev/react` and `@shivaedev/server`: each page that `prerenderPages` returns names its `kind`, and the build's manifest says it too.
- `@shivaedev/server`: Needs pages from this version of `@shivaedev/build`. Build the app again when you update.
