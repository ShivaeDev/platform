---
"@shivaedev/client": minor
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/client`: `mountIn` of an app takes the key of a second app as its second argument, in place of an object. A test kit that hands over `onOpen` or `onConnect` provides `PageWatch` of `@shivaedev/client/ui/PageWatch.ts` to the Layer that `mountIn` returns.

### Fixed

- `@shivaedev/test-kits`: A screen story no longer waits until its time is over when the last thing that the app did was to load code for later. On a phone every story of a visitor could end that way.
