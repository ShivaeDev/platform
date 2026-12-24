---
"@shivaedev/form": minor
"@shivaedev/react": patch
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/form`: A field no longer shows a message because somebody left it. It shows one once they have changed it or pressed the button. `onBlur` is gone from `useField` and `useFieldAt`, and `blur` from the form. Delete every `onBlur={field.onBlur}` and the `onBlur` in the props of your own fields; the typecheck names them.

### Changed

- `@shivaedev/react`: The fields of the account page stay quiet when somebody only passes through them.
- `@shivaedev/create-app`: The fields of a new app stay quiet when somebody only passes through them.
