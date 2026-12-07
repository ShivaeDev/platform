---
"@shivaedev/identity": patch
"@shivaedev/changes": patch
---

### Changed

- `@shivaedev/identity`: the account data export span `BetterAuth.profileExport` is now `Identity.profileExport`, so package-level spans start with their package name while service operations keep `Service.operation`. Update trace queries, dashboards and alerts that match the old name.
- `@shivaedev/changes`: the `recordRead` span `ReadRecorder.recordRead` is now `Changes.recordRead`. Update trace queries, dashboards and alerts that match the old name.
