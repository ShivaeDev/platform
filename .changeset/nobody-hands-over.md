---
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/test-kits`: The stories of an app don't start when a table has both `owner` and `sharedWith`, such as the members of a flat, and no registration says with `beforeAccountDeletion` what becomes of the group when an account is deleted. An app where nothing has to happen writes `beforeAccountDeletion: () => Effect.void`.
