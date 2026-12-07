---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: two module routes that serve the same path, one under a pathless layout or with another parameter name such as `/notes/$id` and `/notes/{$noteId}`, stop `sessionRouter` and `SessionApp` at construction with an error naming the path, instead of TanStack keeping one and never matching the other.
