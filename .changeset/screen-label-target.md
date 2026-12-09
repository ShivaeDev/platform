---
"@shivaedev/test-story": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/test-story`: Every screen driver verb except `dialog` takes a label target, `{ label: "Password" }`, which reaches one visible native input, textarea or select by its computed accessible name and ignores buttons and other elements that share it. It reaches password, date and time inputs, which have no ARIA role, so a kit no longer looks up a label's `for` id. A missing, hidden or ambiguous label fails with its match count.

### Breaking

- `@shivaedev/test-story`: A role and name target no longer reaches a native input, textarea or select; it fails at once, without waiting out `find`'s or `gone`'s budget, with a help line that names the field's label. Replace `find({ role: "textbox", name: "Email" })`, `pressKey({ role: "textbox", name: "Email" }, key)` and other role and name targets for native form controls with `{ label: "Email" }`. Role and name targets for every other element, including custom `role="combobox"` or `role="checkbox"` buttons, are unchanged.
- `@shivaedev/test-story`: The field verbs `enter`, `value`, `select`, `selection`, `focus` and `blur` take a selector or a label target only, typed as `ScreenFieldTarget`. Replace `enter({ role: "textbox", name: "Email" }, value)` with `enter({ label: "Email" }, value)`; a regular expression name becomes a regular expression label.

### Changed

- `@shivaedev/skills`: The story-testing skill names each element the same way in every verb: a native form control by its label, everything else by role and accessible name, and forbids looking up a label's id or a field's type in the kit.
