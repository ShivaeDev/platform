---
"@shivaedev/quality": patch
---

### Changed

- `quality` reads the repository once per run and runs in one Node process. It no longer sets its own heap limit of 2 or 3 GB: Node's default limit applies, and `NODE_OPTIONS=--max-old-space-size=<megabytes>` changes it.
