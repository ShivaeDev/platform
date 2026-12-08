---
"@shivaedev/identity": patch
---

### Fixed

- `defineAuth` returns its options exactly as declared, with no `secret` key. Spreading `AppAuth.options` into new options for `betterAuthMount` now types the mounted Better Auth instance from those options instead of `Auth<never>`, so an app no longer strips `secret` by hand before the spread.
