# @shivaedev/browser-check

See the app you changed. This command takes pictures of your running app, as a phone and as a computer show it, and tells you what looks different than before.

## Look at your app

Start the app, then name the pages and who looks at them:

```sh
pnpm browser-check --page / --page /account --as owner@demo.test
```

The pictures are in `.browser-check`, and their names say the page, the person and the size, such as `account-owner-phone.png`. They show the whole page. A page that scrolls on the phone gets a second picture, `account-owner-phone-scrolled.png`, because only that shows a header behind the phone's clock. Each run empties the folder first. When a script of a page throws, the command prints the error.

`--as` signs in as a person of your demo seed, and you can repeat it. It uses the password that the starter gives these people; set `BROWSER_CHECK_PASSWORD` if yours have another one.

**The pictures are dark.** If you changed colors, look again with `--light`. `--size 1920x700` shows what fits into a window of that size, instead of the phone and the computer. `--text "Your notes"` fails unless each page shows this text.

## Compare old with new

Take the pictures before your change, keep them outside the repository, and compare afterwards:

```sh
pnpm browser-check --page / --page /account --as owner@demo.test
mv .browser-check /tmp/before
# change the app
pnpm browser-check --page / --page /account --as owner@demo.test --against /tmp/before
```

Each line says that a picture is the same or how much of it differs, and `account-owner-phone-difference.png` shows the changed places in red. The time of day and animations do not count as a change. New demo data does, so do not seed again in between. So does what your app remembers of the first visit, such as a message that is no longer new.

## Leave it out of CI

It is for looking. A browser in CI costs minutes on every run, so prove what the app does with [stories](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme).

## Install

An app from `create-app` has it. Otherwise:

```sh
pnpm add -D @shivaedev/browser-check
```

Add `"browser-check": "browser-check"` to your package scripts and `.browser-check/` to `.gitignore`. The first run downloads Chromium. On Linux, the system libraries that Chromium needs must be on the machine.
