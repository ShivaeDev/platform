---
"@shivaedev/client": patch
---

### Fixed

- `@shivaedev/client`: `onDone: goTo(…)` leads on also when a live update takes the page away before the answer comes, such as the page of a space that somebody leaves. It used to stay on "not found". Whoever went to another page meanwhile stays there.
