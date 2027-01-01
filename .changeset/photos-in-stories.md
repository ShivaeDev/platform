---
"@shivaedev/kit": patch
"@shivaedev/test-kits": patch
---

### Fixed

- `@shivaedev/test-kits`: Photos and whatever else waits until it is on the screen now show in the stories of an Effect UI app. An app that removed `IntersectionObserver` in its own kit can delete that.
- `@shivaedev/kit`: The README says when a dialog's button needs a key, so that the dialog stays open while somebody else renames what it is about.
