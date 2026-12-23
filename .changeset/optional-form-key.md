---
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: `useCreate` and `useEditor` no longer ask for a `fixed` value when a form leaves out a key that is optional in the command's payload, such as `callbackURL` when somebody signs up.
