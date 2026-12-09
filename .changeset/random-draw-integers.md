---
"@shivaedev/test-story": patch
---

### Changed

- `randomDraw(draw)` pins only Effect's double draw, which jitter reads. Integer draws now come from the `Random` it replaces instead of always `0`, so code under a pinned draw still draws distinct tokens and ids.
