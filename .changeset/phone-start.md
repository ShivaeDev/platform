---
"@shivaedev/client": patch
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/test-kits`: `installedPhone` starts the `startPhone` of an app on Effect UI as it is, and waits for its client by itself: leave `client` out and write `start: startPhone`. Before, a story had to build the Layer and give back an `unmount` that did nothing. An app on React changes nothing.
