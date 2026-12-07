---
"@shivaedev/releases": patch
---

### Changed

- `releases check` accepts a diff that releases nothing and edits or deletes a pending changeset. A deleted changeset is withdrawn, so `releases plan` and the release coverage check leave it out. A release still cannot rewrite the changesets it leaves pending, beyond adding attribution, and released history stays unchanged.
