---
"@shivaedev/test-story": minor
---

### Changed

- `@shivaedev/test-story`: `find` refuses a role and name target that matches a native input, textarea or select at once, with the help line that names the field's label, instead of retrying it until its wait budget ends. `gone` refuses it at once too.

### Breaking

- `@shivaedev/test-story`: `dialog(target)` takes a selector or a role and name target only; a label target, which never matched a dialog, no longer type-checks. Name the dialog by role and name instead, such as `dialog({ role: "dialog", name: "Preferences" })`.
