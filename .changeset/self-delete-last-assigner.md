---
"@shivaedev/identity": minor
---

### Changed

- `identity.account.delete` refuses the final holder of `AssignRoles` with `PreconditionFailed` while another user exists, so a person cannot leave the remaining users with no one who can assign roles. The only remaining user may still delete their account. The guard applies when the declaration given to `accountDeletion` has `roles`, which `accountDeletion(AppAuth)` passes for a `defineAuth` declaration with roles, and it takes the same transaction lock as `assignRole` and the Users page's delete.
