---
"@shivaedev/build": patch
---

### Changed

- Code goes into the file that every screen waits for once 8 screens use it, not 4. In a large app this file held much that a screen never runs. Marginalia's "Today" opens 0.3 to 0.4 seconds earlier on a slow phone; apps with fewer screens stay as they are.
