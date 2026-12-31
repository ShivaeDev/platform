---
"@shivaedev/test-story": patch
---

### Fixed

- A failed server story points at its own line again. When Node loads the test file itself, the story lost that line and showed the kit's own frames.
