---
"@shivaedev/client": patch
"@shivaedev/kit": patch
---

### Fixed

- `@shivaedev/kit`: who presses quickly through a row of controls loses no press. A second press within a third of a second was dropped also when it was on a neighbour that had stood there all along. It is still dropped where the first press removed a row or opened a dialog or a menu.
- `@shivaedev/client`: a part hears what it is told between its first drawing and the moment it starts to listen.
