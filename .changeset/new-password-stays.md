---
"@shivaedev/build": patch
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/client`: Somebody who sets a new password is no longer sent to sign in when the server refuses the page's old session more than once before the new one arrives.
- `@shivaedev/client`: The `onConnect` of an app also runs in its stories. Until now a test kit that listened for the connection took its place, so what the app does there was never tried.
- `@shivaedev/client`: Two pages at one address, or a missing page for `/*`, stop the build with the reason. Until now it stopped without one.
- `@shivaedev/client`: A picture for shared links that breaks while the app is built stops the build. Until now the build wrote an empty picture.
- `@shivaedev/build`: A picture for shared links that an app on Effect UI cannot draw stops the build with the address of its page and the reason.
