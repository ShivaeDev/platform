---
"@shivaedev/quality": minor
"@shivaedev/create-app": patch
---

### Quality rules

- `@shivaedev/quality`: `useFormMethod` is on, so every `<form>` names its `method`. A form without one, submitted before its page's JavaScript has loaded, puts the values of its named fields into the address. Write `<form method="post" onSubmit={…}>`.

### Changed

- `@shivaedev/create-app`: The forms of a new app and of a generated resource name `method="post"`.
