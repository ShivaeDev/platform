---
"@shivaedev/native": minor
"@shivaedev/test-kits": minor
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/native`: The `updates` part brings a newer page from the host to installed phone apps without a store release. The declaration names `parts.updates` with its public key, an RSA key of 2048 bits, and the first store builds that take updates. `shivaedev-native updates keys <file>` makes the key pair, `shivaedev-native updates build` signs and seals the page into `dist-updates/`, and `nativeUpdates(app)` serves it from the host. On the phone, `pageUpdate` and `takePageUpdate` from `client/pageUpdate.ts` tell the screens where the update is, and `useUnsavedWork` keeps it from restarting the page while something is unsaved. The page refuses a release that the key did not sign, one for another app, host or channel, one dated more than a day ahead and one older than its page, and the plugin's native code installs only an archive that the key sealed. The phone finds the update it holds by the checksum of its archive, never by its label, and a waiting update starts only while the host still names it. An update that does not start is rolled back, and the host's error log hears of it.
- `@shivaedev/native`: `release` refuses a build below `parts.updates.minimumBuild`, a host that serves no update, an update that the declared key did not sign, and a signed file whose updater plugin has any setting other than those the part writes.
- `@shivaedev/test-kits`: `fakeUpdates` from `native/adapters/fakeUpdates.ts` is the updater and the host's pages for an application's stories, including a page script that installs a page itself.
- `@shivaedev/contract`: `sendErrorReport` from `adapters/sendErrorReport.ts` sends one report to the host's error log, with the stored credential of a named host, and says whether the host took it, refused it or never got it.

### Breaking

- `@shivaedev/react`: `client/adapters/sendErrorReport.ts` and `client/reportCredential.ts` moved to `@shivaedev/contract/adapters/sendErrorReport.ts` and `@shivaedev/contract/reportCredential.ts`. Import them from there; `sendErrorReport` now takes `{ kind, message, stack }` and adds the page's address itself.
- `@shivaedev/test-kits`: `native/brokenUpdates.ts` is gone. A story that needs the store's plugin broken gives `fakeStore` its `broken` option, and the `BrokenPlugin` type comes from `native/brokenCall.ts`.
