---
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/react`: A page starts to load when somebody points at its link or touches it, not only when they let go, so it opens sooner. Links nobody points at load nothing. A `beforeLoad` or a loader that does more than read, throw or redirect now also does it for a link that is only pointed at; move that into the page.
