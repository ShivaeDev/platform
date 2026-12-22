---
"@shivaedev/react": patch
---

### Fixed

- A save or a command finishes when the person leaves the screen that started it. It used to be cancelled about 400 ms after they left, and nobody told them.
- The notice of such a save or command, a success as well as a failure, appears on the screen the person is on by then. A message for a field of the form they left appears as a notice too.
