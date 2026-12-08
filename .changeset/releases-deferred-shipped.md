---
"@shivaedev/releases": patch
---

### Fixed

- `checkReleaseCoverage` fails a frozen release when a changeset it leaves pending names a package the release publishes, naming the file and asking to let the release PR regenerate. Such a package would otherwise ship the change from main without its note.
