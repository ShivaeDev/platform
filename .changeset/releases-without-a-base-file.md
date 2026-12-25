---
"@shivaedev/releases": patch
---

### Changed

- A standing release needs no `.changeset/release-base` any more: `releases check` leaves every later change note for the next release unless it names a package that this release publishes. Delete the file.
