---
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: a form takes `save` from `useCreate` and `useEditor` as it is: `<form onSubmit={create.save}>`. It keeps the browser from loading the page anew, also while a save is running, so the handler with `event.preventDefault()` around it can go. `save()` without an event works as before.
