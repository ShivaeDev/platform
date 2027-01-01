---
"@shivaedev/server": patch
---

### Changed

- The page of a signed-in person asks for its own code at low priority, so the app's start arrives first and runs while the rest still loads. Marginalia's "Today" opens 0.2 seconds earlier on a slow phone.
