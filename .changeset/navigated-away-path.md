---
"@shivaedev/test-story": patch
"@shivaedev/skills": patch
"@shivaedev/quality": patch
---

### Changed

- `@shivaedev/test-story`: The screen driver's `navigatedAway(destination)` also accepts a same-site path such as `/sign-in`, resolved against the page's URL, so a story waits for a redirect made outside React, such as Better Auth assigning `location.href`.
- `@shivaedev/skills`: The story-testing skill names `navigatedAway` as the wait for a page departure made outside React.
- `@shivaedev/quality`: `tests/wait-on-events` points a timed wait at `navigatedAway()` for a page departure.
