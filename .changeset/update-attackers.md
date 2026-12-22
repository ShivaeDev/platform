---
"@shivaedev/test-kits": minor
---

### Breaking

- `fakeUpdates(...).pageScriptInstalls(name)` takes only the name. The script always hands the plugin a seal of its own, so drop the options and expect `"refused"`. No story can replay a page that the host sealed any more.
- `fakeUpdates(...).publishes(name, { forged })` no longer takes `"altered"`. Use `"signed with another key"`, which the app refuses for the same reason.
