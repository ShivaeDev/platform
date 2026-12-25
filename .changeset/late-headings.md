---
"@shivaedev/admin": patch
"@shivaedev/react": patch
---

### Fixed

- `@shivaedev/react`: A page whose `<h1>` comes with its data gives it the keyboard and the screen reader once it is there, where before the focus stayed on nothing and the screen reader said nothing. Somebody who has moved on to a field or a button by then is left alone.
- `@shivaedev/admin`: The label of a day in the charts of `/admin` stays on the screen of a phone with large text.
