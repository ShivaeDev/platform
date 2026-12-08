---
"@shivaedev/test-story": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-story`: The screen driver's field verbs `enter`, `value`, `select`, `selection`, `focus` and `blur` take a `ScreenFieldTarget`, a selector or `{ label }`, which names the field by its computed accessible name through the same lookup as `labelledText`. It reaches password, date and time inputs, which have no ARIA role, so a kit no longer looks up a label's `for` id. A missing, hidden or ambiguous label fails with the number of fields it matched.

### Breaking

- `@shivaedev/test-story`: The field verbs no longer take a role/name target, and `click`, `submit`, `text`, `pressKey`, `hover`, `find`, `gone`, `within` and `dialog` do not take a label target. Replace `enter({ role: "textbox", name: "Email" }, value)` with `enter({ label: "Email" }, value)`, and `select({ role: "combobox", name: "Plan" }, value)` or `focus`, `blur`, `value` and `selection` on a role/name target with the same verb on `{ label: "Plan" }`. A regular expression name becomes a regular expression label.

### Changed

- `@shivaedev/skills`: The story-testing skill names form fields by label and other targets by role and accessible name, and forbids looking up a label's id or a field's type in the kit.
