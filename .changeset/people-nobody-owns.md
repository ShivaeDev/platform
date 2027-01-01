---
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: A test that starts your app with `startedHost` fails when a table has a column named like the owner of another table, such as `user_id`, but neither an `owner` mark nor a foreign key. Until now its rows stayed when the person deleted their account, and nothing told you.
