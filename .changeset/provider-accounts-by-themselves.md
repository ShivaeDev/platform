---
"@shivaedev/server": patch
---

### Fixed

- A module with `middleware: AuthenticatedUserWithProviderAccounts` works without anything in its registration. Without `authenticatedUserWithProviderAccountsLayer()` every call of such a module failed with an internal error, and with it in `services`, as the guide said, the app did not compile. If you serve the module through hand-written `handlers` only to merge that layer in, register it as `module` and delete the layer.
