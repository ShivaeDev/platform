---
"@shivaedev/native": minor
---

### Added

- `@shivaedev/native`: The declaration takes an optional `ios` key with the `purposes` and `entitlements` that the app's own native plugins need. `sync` writes them into `Info.plist` and `App.entitlements`, and `release` accepts exactly those purpose strings and checks those entitlements in the signed app. An app that declares none gets the same projects as before.
