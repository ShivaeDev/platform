---
"@shivaedev/identity": patch
---

### Fixed

- In an app without roles whose Better Auth user has a field called `permissions`, the values of that field no longer count as permissions. Before, a person who could write the field could open every door that asks for a permission. An app with roles was not affected.
