---
"@shivaedev/test-story": patch
---

### Fixed

- A failed `expect` inside an effect that `answered`, `captureOutcome`, `answerOf`, `causeWords` or `renderOutcome` captures fails its story. Before, it became an answer such as "died with …", and the story passed when nobody read that answer.
