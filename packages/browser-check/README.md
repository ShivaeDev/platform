# @shivaedev/browser-check

See the app you changed. This command takes pictures of your running app, as a phone and as a computer show it, and tells you what looks different than before.

## Look at your app

Start the app, then name the pages and who looks at them:

```sh
pnpm browser-check --page / --page /account --as owner@demo.test
```

The pictures are in `.browser-check`, and their names say the page, the person and the size: `account-owner-phone.png`, `account-owner-computer.png`. They are dark and show the whole page. A page that scrolls on the phone gets a second picture, `account-owner-phone-scrolled.png`, because only that shows a header behind the phone's clock. Each run empties the folder first.

| Option                | What it does                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `--page /path`        | The page to look at. Repeat it for more pages; without it you get `/`.                            |
| `--as person@app`     | Signs in as a person of your demo seed. Repeat it to see the same pages as somebody else.         |
| `--size 1920x700`     | What fits into a window of this size, instead of the phone (390x844) and the computer (1440x900). |
| `--light`             | The light theme.                                                                                  |
| `--text "Your notes"` | Fails unless each page shows this text.                                                           |
| `--url`               | Another address than `http://127.0.0.1:5173`.                                                     |
| `--against folder`    | Compares with the pictures of an earlier run.                                                     |

`--as` uses the password that the starter gives its demo people. Set `BROWSER_CHECK_PASSWORD` if yours have another one. If your app always needs a password or an address of its own, put it into the `browser-check` script of your `package.json`.

## Compare old with new

Take the pictures before your change, keep them outside the repository, and compare afterwards:

```sh
pnpm browser-check --page / --page /account --as owner@demo.test
mv .browser-check /tmp/before
# change the app
pnpm browser-check --page / --page /account --as owner@demo.test --against /tmp/before
```

Each line says that a picture is the same or how much of it differs, and `account-owner-phone-difference.png` shows the changed places in red. The pages believe it is the time of the first run, and animations stand still, so neither shows up as a change. Do not seed again in between, because new demo data is a change too. So is what your app remembers of the first visit, such as a message that is no longer new.

## Set it up

An app from `create-app` has it. Otherwise:

```sh
pnpm add -D @shivaedev/browser-check
```

Add `"browser-check": "browser-check"` to your package scripts and `.browser-check/` to `.gitignore`. The first run downloads Chromium. On Linux, the system libraries that Chromium needs must be on the machine.

A phone app has the space of [the phone's bars](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme) in its pictures while `pnpm dev` serves it.

## Programmatic use

Compose page checks with the `Browser` service from `@shivaedev/browser-check/Browser.ts` and provide the `playwright` Layer from `@shivaedev/browser-check/adapters/playwright.ts`. Open a scoped session, sign in through its HTTP endpoint when needed, and create pages with `session.newPage()`. Pages support visits, text checks and pictures, and `page.uncaughtErrors` lists the message of every error the page's scripts threw and nothing caught, in order, since the page opened; an error a script only logs is not on it. A page is signed in as the person who signed in last before it was created.

End-to-end browser tests do not belong in an app's CI: they cost CI minutes on private repositories. Prove behavior with stories. Browser check is for looking at the app locally; keep it out of CI and `pnpm ready`.
