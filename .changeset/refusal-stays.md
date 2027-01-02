---
"@shivaedev/client": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/client`: When two people press the same thing and the second is refused, their row often goes in the same moment, and the reason with it. It now moves to the corner of the page when the control goes before anybody can have read it.
- `@shivaedev/kit`: A control keeps the words of a refusal alive for a moment, for `send` to tell them elsewhere.
