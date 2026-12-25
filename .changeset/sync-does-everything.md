---
"@shivaedev/native": patch
---

### Changed

- `shivaedev-native sync` links the plugins and the page into the projects on every run, also when nothing changed. It says `written` for each project, never `current`.
- `shivaedev-native updates build` gives every release the time at which it was built. It no longer takes over the time of a release that an earlier build left in `dist-updates/`.
- When the installed Capacitor does not fit, `sync` also names the version that this package is made for.
