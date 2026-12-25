---
"@shivaedev/browser-check": minor
---

### Breaking

- `browser-check` signs in with `--as person@example.com` instead of `BROWSER_CHECK_EMAIL`. The password still comes from `BROWSER_CHECK_PASSWORD`; without it, the command uses the password of the starter's demo people.
- The files in `.browser-check` are named after what they show, such as `notes-ada-phone.png`, instead of `1.png`.
- `session.newPage` is a function, and `page.screenshot` is gone: `page.wholePage` and `page.window` give the picture itself.

### Added

- `browser-check` photographs every page as a phone and as a computer, in the dark theme, and a long page on the phone also scrolled to its end. `--size 1920x700` looks at one other window, `--light` at the light theme. An app can delete its own screenshot script.
- `browser-check --against <folder>` compares the pictures with those of an earlier run, says how much of each one differs, and marks the changed places in a picture.
