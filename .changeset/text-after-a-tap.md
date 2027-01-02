---
"@shivaedev/client": patch
"@shivaedev/form": patch
"@shivaedev/kit": patch
---

### Changed

- `@shivaedev/form`: A text with `{ enter: "saves" }` is always a box that grows with what somebody types. With a limit of 200 letters or fewer it was one line, and the start of a longer text went out of sight.

### Fixed

- `@shivaedev/client`: When a form goes after somebody tapped into it and typed, no focus ring appears around the words or the whole part of the page that stood beside it. People who go by Tab still see the ring.
- `@shivaedev/kit`: A `Textarea` no longer grows out of its form sideways when somebody pastes a long link.
