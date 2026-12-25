---
"@shivaedev/contract": patch
---

### Fixed

- The first answer of a live query, and the word that a command's change is on the screen, reach the page one round trip sooner. The server sent each part of an answer by itself and waited for the page to acknowledge the part before it.
