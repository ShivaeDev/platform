---
"@shivaedev/client": patch
"@shivaedev/kit": patch
"@shivaedev/skills": patch
---

### Changed

- `@shivaedev/kit`: On a screen narrower than 40rem notices stand over the page's header, just below the clock, instead of below the header. What stands right under your header stays free, and your app no longer has to know how high its header is: delete a rule of yours that moves `.kit-notices` below it.
