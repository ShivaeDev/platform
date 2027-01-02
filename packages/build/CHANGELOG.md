# Changelog

## 0.40.0 - 2027-01-02

### Fixed

- An app whose colors are the browser's own, such as `Canvas`, or are set by a script builds again. The picture for its shared links is drawn without them.

### Breaking

- `shivaedev-build generate` no longer writes `src/generated/client/modules.ts` and `src/generated/client/adminScreens.ts`. Delete what still imports them.

## 0.39.2 - 2027-01-02

### Fixed

- A picture for shared links that an app on Effect UI cannot draw stops the build with the address of its page and the reason.

## 0.39.1 - 2027-01-02

### Changed

- Update `@shivaedev/quality` from 0.127.0 to 0.127.1.

## 0.39.0 - 2027-01-02

### Added

- A query may answer a `DateTime.TimeZone.Named`.

## 0.38.5 - 2027-01-01

### Changed

- An open page is back as soon as `pnpm dev` has restarted the server. Before, it asked again after 0.5, 1, 2 and 4 seconds, and each failed try printed a stack.
- When the port of `pnpm dev` is taken, it says whether another `pnpm dev` holds it, in which folder, and how to end it.

## 0.38.4 - 2027-01-01

### Changed

- Update `@shivaedev/environment` from 0.5.0 to 0.6.0.
- Update `@shivaedev/quality` from 0.126.0 to 0.126.1.

## 0.38.3 - 2027-01-01

### Changed

- Code goes into the file that every screen waits for once 8 screens use it, not 4. In a large app this file held much that a screen never runs. Marginalia's "Today" opens 0.3 to 0.4 seconds earlier on a slow phone; apps with fewer screens stay as they are.

## 0.38.2 - 2027-01-01

### Changed

- Update `@shivaedev/quality` from 0.125.2 to 0.125.3.

## 0.38.1 - 2027-01-01

### Changed

- `pnpm generate` says to read a setting with `Effect.orDie` when an operation can fail with `ConfigError`.
- A page with `prerendered: true` brings its styles with it and shows without a second request. With both, the front page of an app opens on a slow phone after 0.8 seconds instead of 1.6.

## 0.38.0 - 2027-01-01

### Added

- Two apps run at once when the second has `PORT=3100` and `PUBLIC_URL=http://127.0.0.1:5273` in its `.env.local`. The dev server takes its port from `PUBLIC_URL`, so links in mails, sign-in and the page agree.

### Fixed

- `pnpm generate` refuses an exported registration of a mail queue without `satisfies AppModule`, which it left out without a word.

### Breaking

- `appViteConfig(plugins, { webPort: 5273 })` is `appViteConfig(plugins)` with `PUBLIC_URL=http://127.0.0.1:5273` in `.env.local`.

## 0.37.0 - 2027-01-01

### Added

- The picture of a shared link can be drawn from Effect UI's elements.

## 0.36.0 - 2027-01-01

### Added

- A PNG at `public/share.png` is the picture that a chat shows for a link to your first page.

### Fixed

- `shivaedev-build generate` removes a list that the app stopped using, such as `src/generated/client/modules.ts` after an app left React. It stayed in existing checkouts before, and the type check failed on its imports.
- Find the schema of a brand that a package's service returns, although the module does not import that schema.

## 0.35.0 - 2027-01-01

### Added

- `pnpm generate` names the file when an admin page or module is missing its permission, has the name or the address of a ready one, or shares its name with another.

### Fixed

- An operation that returns one of two objects written in place, such as `{ state: "open", name }` or `{ state: "over", why }`, no longer counts as stale after every `generate`.

### Breaking

- Every exported `defineModule` is served, on React too. Take your own modules out of `module` and `admin` in your registrations, and delete a registration that then holds nothing. `pnpm generate` names each one.

## 0.34.0 - 2026-12-31

### Added

- `pnpm generate` finds every exported `page` and writes the routes, the contracts and the list of pages, each loaded when somebody goes there.

## 0.33.4 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.122.4 to 0.122.5.

## 0.33.3 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.122.3 to 0.122.4.

## 0.33.2 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.122.2 to 0.122.3.

## 0.33.1 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.122.1 to 0.122.2.

## 0.33.0 - 2026-12-31

### Added

- `vite build` leaves a map to the source files beside each script of the app, without the source text. Libraries and builds for installed apps get none.

## 0.32.23 - 2026-12-31

### Changed

- When a module does not compile, `generate` lists the compile errors first, and then what it could not read because of them.

## 0.32.22 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.120.1 to 0.121.0.

## 0.32.21 - 2026-12-31

### Changed

- When `generate` refuses a module, it now also prints the compile errors in the files behind it, and tells you when an operation's `run` is an arrow instead of a generator method.

## 0.32.20 - 2026-12-31

### Changed

- An app's code comes in fewer files: one for what the first page needs and one for what four or more lazy pages share. An app with many lazy pages opens faster, most of all when the phone already has the files.

## 0.32.19 - 2026-12-31

### Changed

- `shivaedev-build generate` names only the files that changed and counts the rest. A failed run prints each problem once.
- The build warns about a large chunk from 1,000 kB on. The libraries of a new app alone passed Vite's limit of 500 kB.

## 0.32.18 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.118.1 to 0.119.0.

## 0.32.17 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.118.0 to 0.118.1.

## 0.32.16 - 2026-12-31

### Changed

- Update `@shivaedev/quality` from 0.117.4 to 0.118.0.

## 0.32.15 - 2026-12-30

### Changed

- Align published dependency requirements with the workspace.

## 0.32.14 - 2026-12-28

### Changed

- Update `@shivaedev/quality` from 0.117.2 to 0.117.3.

## 0.32.13 - 2026-12-26

### Changed

- Update `@shivaedev/quality` from 0.117.1 to 0.117.2.

## 0.32.12 - 2026-12-26

### Changed

- Update `@shivaedev/quality` from 0.117.0 to 0.117.1.

## 0.32.11 - 2026-12-25

### Changed

- `vite build` puts a brotli copy, `.br`, beside each script and style. An installed app gets none.

## 0.32.10 - 2026-12-25

### Changed

- Update `@shivaedev/quality` from 0.116.0 to 0.117.0.

## 0.32.9 - 2026-12-25

### Changed

- Update `@shivaedev/quality` from 0.115.13 to 0.116.0.

## 0.32.8 - 2026-12-25

### Changed

- Update `@shivaedev/quality` from 0.115.12 to 0.115.13.

## 0.32.7 - 2026-12-25

### Changed

- Update `@shivaedev/quality` from 0.115.11 to 0.115.12.

## 0.32.6 - 2026-12-25

### Changed

- Update `@shivaedev/quality` from 0.115.10 to 0.115.11.

## 0.32.5 - 2026-12-24

### Fixed

- When `run` fails with an error class of a package, such as Effect's `NoSuchElementError`, `generate` says how to answer it with a failure of your own. It asked to export a class that is not yours.
- When `run` returns or fails with `any` or `unknown`, `generate` says to check that the imports behind it exist, which is the usual cause.

## 0.32.4 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.8 to 0.115.9.

## 0.32.3 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.7 to 0.115.8.

## 0.32.2 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.6 to 0.115.7.

## 0.32.1 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.5 to 0.115.6.

## 0.32.0 - 2026-12-24

### Added

- While you develop an app with a `src/nativeApp.ts`, a window as narrow as a phone shows a clock and leaves the space of a phone's bars, so you see what slides under them.

## 0.31.1 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.3 to 0.115.4.

## 0.31.0 - 2026-12-24

### Added

- A link to any page of the app shows the app's name, its description and a picture in a chat. The build also draws the icons for a home screen from the SVG in `index.html` and writes a web manifest. An app that names its own keeps them.

## 0.30.0 - 2026-12-24

### Added

- Pages for visitors are written beside the marketing pages, without an entry in `sitemap.xml`. An invitation opens with the page to sign up.

### Changed

- The build finds the classes of the account page by itself.

### Fixed

- `pnpm dev` also sends `/calendar/callback` and `/push/answer` to your server, so a developer can connect a Google calendar and answer a notification locally.

### Breaking

- Update it together with `@shivaedev/react` and `@shivaedev/server`: each page that `prerenderPages` returns names its `kind`, and the build's manifest says it too.

## 0.29.3 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.115.0 to 0.115.1.

## 0.29.2 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.114.0 to 0.115.0.

## 0.29.1 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.113.2 to 0.114.0.

## 0.29.0 - 2026-12-24

### Added

- Draw a picture for every prerendered page, from its title and description with the app's name, icon, colors and font, and write the canonical address and the preview tags that go with it.
- Write `sitemap.xml` and `robots.txt` from the prerendered pages.
- an app that has `@shivaedev/feedback` gets the styles of its dialog and inbox.

### Breaking

- Need the `@shivaedev/server` of the same release, which completes the addresses in the pages. An app that wrote its own `robots.txt` or `sitemap.xml` into `public/` deletes it.

## 0.28.8 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.113.0 to 0.113.1.

## 0.28.7 - 2026-12-24

### Changed

- Update `@shivaedev/quality` from 0.112.3 to 0.113.0.

## 0.28.6 - 2026-12-23

### Fixed

- `pnpm dev` applies a migration that is saved while the generator still works on another file. It restarted the server on the new code and left the migration out until the next save.

## 0.28.5 - 2026-12-23

### Changed

- Update `@shivaedev/quality` from 0.112.1 to 0.112.2.

## 0.28.4 - 2026-12-23

### Changed

- Update `@shivaedev/quality` from 0.112.0 to 0.112.1.

## 0.28.3 - 2026-12-23

### Changed

- Update `@shivaedev/quality` from 0.111.0 to 0.112.0.
- Update `@shivaedev/service` from 0.10.2 to 0.11.0.

## 0.28.2 - 2026-12-23

### Fixed

- `pnpm dev > dev.log` in the app's folder no longer starts a server that ended, for example on a missing setting, again and again. A change to a `.log` file is not a save.

## 0.28.1 - 2026-12-23

### Changed

- Update `@shivaedev/quality` from 0.110.0 to 0.110.1.

## 0.28.0 - 2026-12-23

### Changed

- The first visit after you deploy a change to your app is faster. The build now keeps the libraries in a file of their own, so a returning browser fetches only your code again: about 0.5 seconds less on good 4G and 1.5 seconds less on a weak connection, measured with a new app. You change nothing. A deployment that also updates a library sends the libraries once more.

### Fixed

- `pnpm dev` keeps running when `vite.config.ts` and a server file are saved at the same moment, and the server starts on the new generated client.
- `pnpm dev` restarts the server on the new generated client also when the machine is so busy that the generator starts late. Before, the server kept the old client until the next save.
- When a page imports server code, the dev server shows the whole import chain over it, also when the machine is busy while the page loads for the first time.

### Breaking

- `appViteConfig` takes no list of addresses. `pnpm dev` sends `/rpc`, `/mcp` and everything under `/api/`, `/_platform` and `/.well-known` to your server. Delete the list: `appViteConfig([tailwindcss(), react()])`. Options such as `{ webPort: 5273 }` are now the second argument. Give a route of your own that Vite has to forward an address under `/api/`. `/health` answers on your server's own port.
- `shivaedev-build dev` replaces `runDevelopment` and starts `src/server/main.ts`.

## 0.27.1 - 2026-12-23

### Changed

- Update `@shivaedev/quality` from 0.109.0 to 0.109.1.

## 0.27.0 - 2026-12-23

### Added

- `pnpm generate` finds every exported `adminScreen(...)` outside server code and writes the list to `src/generated/client/adminScreens.ts`. It refuses one in a `server/` folder.
- `pnpm dev` applies a new migration when you save it and restarts the app once, after the client is generated. A migration that fails says so in the terminal and the app keeps running as it was.
- `pnpm dev` says so when you save a migration that is applied already. The database keeps the first version, so write a new migration or run `pnpm db:setup --fresh`.

### Changed

- It depends on `typescript` in place of the alias `@typescript/native`.

### Breaking

- `appViteConfig` and `appTestConfig` no longer take a list of export conditions. Delete the `[]`: `appViteConfig([tailwindcss(), react()], ["/health"])` and `appTestConfig()`.
- `appTestConfig` no longer takes options for the tests. For another number of workers use Vitest's `mergeConfig(appTestConfig(), { test: { maxWorkers: 3 } })`.

## 0.26.0 - 2026-12-23

### Added

- `appViteConfig` adds that file behind the `@import "tailwindcss"` of an application's stylesheet. Delete these lines from your stylesheet and keep the values in `:root`. A line that you keep wins over the added one.
- `vite build` fails when a page uses one of these colors and the stylesheet gives it no value, and names the color.
- With such a `PUBLIC_URL`, Vite listens at that address and tells the app about it.

### Breaking

- `dark:` classes follow the class `dark` of the page in every application that uses `appViteConfig`. An application whose `dark:` classes followed the system's color scheme, because its stylesheet had no `dark` variant, puts `data-theme="system"` on the `<html>` of its `index.html`, and the build keeps the class current.

## 0.25.0 - 2026-12-22

### Added

- `appTestConfig()` reads `.env.local`, so `pnpm vitest` and an editor test with the same settings as the test script. A variable that is already set wins.
- the dev server shows over the page when the browser asks for a module, an operation or a file under a `server/` folder, with the import chain that leads there. Until now only `vite build` said so.
- `data-theme="system"`, `"light"` or `"dark"` on the `<html>` of `index.html` names the theme of a person who has not chosen one, and the build turns every page light or dark before its first paint. An app with a theme picker of its own then deletes the inline script and the `theme-color` tags of `index.html`, the code that reads and writes the `theme` storage key, listens to `prefers-color-scheme` and sets the `dark` and `light` classes, and its call where the app starts. In its stylesheet `:root` says `color-scheme: light`, `:root.dark` says `color-scheme: dark`, and `:root.light` goes.

### Changed

- `generate` derives only the modules that changed after a new file appears, instead of reading every module's imports again.

### Fixed

- `generate` refuses a module when one of its files imports something that resolves to nothing, and names the file and the import; it used to write a client that silently lacked the fields that came from there. The dev server generates by itself once the file exists.

## 0.24.0 - 2026-12-22

### Changed

- The generator reads the parts of a registration only from an `AppModule` that `@shivaedev/server` declares as a type alias, as every release since that alias does. With an older server that declares an interface, `generate` stops and says to install both packages from the same Platform release.
- The bundle check reports every server module the browser reaches, each with its import chain, instead of the nearest one.

### Fixed

- The dev server takes a refusal off the page when its repair restores the last generated files, such as an undone edit.

### Breaking

- `oldFormFolders` is gone from `appViteConfig`'s fourth argument and from `buildPlugin`, which takes no argument now. Move each listed feature to `defineModule`, import its generated client in the browser, and remove the option.
- `@shivaedev/build/adapters/vitePlugin.ts` is now `@shivaedev/build/adapters/buildPlugin.ts`. A Vite config that uses `buildPlugin` without `appViteConfig` changes that import.

## 0.23.2 - 2026-12-22

### Changed

- `shivaedev-build generate`, the Vite plugin and the Vitest setup read an application's types through TypeScript 7, the compiler that type-checks it, and the package no longer depends on TypeScript 6. The first run, a run with nothing to do and each regeneration in the dev server take half the time or less, and a run with nothing to do starts no compiler.
- The generated files stay the same, except that a field written after an object spread, such as `durationMs` in `{ ...job, durationMs }`, comes last in its struct instead of first.
- An operation may return a type that is left with no fields, such as `Omit<{ a: number }, "a">` or `Record<never, number>`; it travels as an empty object. `generate` used to refuse it, because it could not tell such a type from a record keyed by a branded literal, which it still refuses.

### Fixed

- `generate` notices an edit to the `imports` or `exports` of a `package.json`. It used to report the modules as unchanged until another input changed.

## 0.23.1 - 2026-12-22

### Changed

- Update `@shivaedev/quality` from 0.103.1 to 0.104.0.

## 0.23.0 - 2026-12-22

### Fixed

- `vite build` works in a git worktree inside a checkout that has no packages installed. Vite used to find the checkout's `tsconfig.json` above the worktree and stopped at the package it extends.

### Breaking

- `appViteConfig` no longer reads `paths` from a tsconfig. An application that declares them moves each one to `imports` in its `package.json`, as `#` imports, which Vite, Node and TypeScript all follow.

## 0.22.1 - 2026-12-22

### Changed

- Update `@shivaedev/quality` from 0.102.0 to 0.103.0.

## 0.22.0 - 2026-12-22

### Changed

- `shivaedev-build generate` no longer takes the machine-wide heavy lock, so it no longer waits behind another project's lint, tests or build, and neither does a `pnpm install` whose `prepare` script runs it.

### Breaking

- The `vite` peer moves from 8.4.1 to 8.4.3. Install `vite@8.4.3`.

## 0.21.0 - 2026-12-22

### Changed

- A failure of `shivaedev-build` begins with `shivaedev-build: ` and ends with the message of each cause.

### Breaking

- `command.ts` is now `generateCommand.ts` and no longer exports `buildCommand`. Import `generateCommand`, its only subcommand.

## 0.20.3 - 2026-12-21

### Changed

- Update `@shivaedev/quality` from 0.100.12 to 0.100.13.

## 0.20.2 - 2026-12-21

### Fixed

- `appViteConfig` adds the application's export conditions to Vite's own client conditions, so the browser bundle takes a dependency's `browser` and `module` entries over its default one and an application no longer has to restore Vite's conditions after the call.

## 0.20.1 - 2026-12-21

### Changed

- Update `@shivaedev/quality` from 0.100.11 to 0.100.12.

## 0.20.0 - 2026-12-21

### Added

- `vite build` writes an `og:image` that names a path as the path's address under the origin of `PUBLIC_URL`; a deployment's build without `PUBLIC_URL` then fails, saying to set it.
- `vite build` writes `dist/prerendered.json`, `{ "paths": [...] }`, listing the prerendered pages, for a service worker to fetch and send those paths to the server instead of answering them with the app shell.
- A prerendered page's own `<title>` or `<meta name="description">` replaces the app's and keeps the app's value in a `data-default` attribute, where the browser finds it for a route that names none.

### Fixed

- `generate` refuses a rejection class declared in an operation's own file, naming the operation, whether `run` or its read policy fails with it, the class and its tag, and the file, and asks to move the class to a module the operation imports. The generated file imports each rejection from its file, so the browser would otherwise import server code.
- A prerendered page whose title or head contains `$` keeps it as written instead of reading it as a replacement pattern.

## 0.19.14 - 2026-12-15

### Changed

- Update `@shivaedev/quality` from 0.100.9 to 0.100.10.

## 0.19.13 - 2026-12-15

### Changed

- Update `@shivaedev/quality` from 0.100.8 to 0.100.9.

## 0.19.12 - 2026-12-15

### Changed

- Update `@shivaedev/quality` from 0.100.7 to 0.100.8.

## 0.19.11 - 2026-12-14

### Changed

- Update `@shivaedev/quality` from 0.100.6 to 0.100.7.

## 0.19.10 - 2026-12-14

### Changed

- `vite build --mode native` prerenders no marketing pages, because the installed app opens its bundled `index.html`.

## 0.19.9 - 2026-12-14

### Changed

- Update `@shivaedev/quality` from 0.100.4 to 0.100.5.

## 0.19.8 - 2026-12-14

### Changed

- Update `@shivaedev/quality` from 0.100.3 to 0.100.4.

## 0.19.7 - 2026-12-13

### Changed

- Update `@shivaedev/quality` from 0.100.2 to 0.100.3.

## 0.19.6 - 2026-12-10

### Changed

- Update `@shivaedev/quality` from 0.100.1 to 0.100.2.

## 0.19.5 - 2026-12-10

### Changed

- Update `@shivaedev/quality` from 0.100.0 to 0.100.1.

## 0.19.4 - 2026-12-10

### Changed

- Update `@shivaedev/quality` from 0.99.0 to 0.100.0.

## 0.19.3 - 2026-12-10

### Changed

- Update `@shivaedev/quality` from 0.98.0 to 0.99.0.

## 0.19.2 - 2026-12-10

### Changed

- Update `@shivaedev/quality` from 0.97.0 to 0.98.0.

## 0.19.1 - 2026-12-09

### Changed

- Update `@shivaedev/quality` from 0.96.0 to 0.97.0.

## 0.19.0 - 2026-12-09

### Breaking

- The `vite` peer moves from 8.4.0 to 8.4.1. Install `vite@8.4.1`.

## 0.18.3 - 2026-12-08

### Changed

- Update `@shivaedev/quality` from 0.95.0 to 0.95.1.

## 0.18.2 - 2026-12-08

### Changed

- Update `@shivaedev/heavy-lock` from 0.13.0 to 0.13.1.
- Update `@shivaedev/quality` from 0.94.0 to 0.95.0.

## 0.18.1 - 2026-12-08

### Changed

- Update `@shivaedev/quality` from 0.93.0 to 0.94.0.

## 0.18.0 - 2026-12-08

### Breaking

- `buildPlugin` and `appViteConfig` no longer take `serverOnly`; the bundle check ends a chain only at module files, operation files, `server/` folders, Node builtins and `effect/sql`. Migrate by deleting the `serverOnly` option and importing each package listed there only from files under a `server/` folder, so a browser import of it still fails the build at that folder.
- `bundleCheck` from `@shivaedev/build/adapters/bundleCheck.ts` takes one `{ oldFormFolders }` object instead of `(serverOnly, oldFormFolders)`. Migrate `bundleCheck(serverOnly, oldFormFolders)` to `bundleCheck({ oldFormFolders })`, and import the packages that were in `serverOnly` only from files under a `server/` folder.
- `ServerCodeOptions` from `@shivaedev/build/serverCode.ts` no longer has `serverOnly`, so `serverCodeIn` no longer ends a chain at a listed package. Migrate by dropping `serverOnly` from the options and importing those packages only from files under a `server/` folder.
- `appViteConfig` no longer takes an `apiPort` option. The dev server's proxy reaches the application host at the port in `PORT`, then 3000, the same setting the host listens on. An app that passed `apiPort` sets `PORT` in the environment that starts `pnpm dev` instead, such as `.env.local`, and drops the option.

## 0.17.0 - 2026-12-08

### Breaking

- `appViteConfig` and `buildPlugin` no longer take `bundleCheck`; the bundle check always runs. An application with old-form contracts or operation files in its browser bundle lists their folders in `oldFormFolders` instead of passing `bundleCheck: false`.
- the dev server no longer reads `VITE_PORT`. It listens on 5173; an app that needs another port sets `webPort` in the fourth argument of `appViteConfig`.

## 0.16.0 - 2026-12-08

### Breaking

- the generator no longer writes a query's `transient` tags into its wire entry; mark the error class instead of listing its tag.

## 0.15.0 - 2026-12-07

### Added

- the generator writes the `transient` tags of a query written with `run` into its wire entry, so the browser reads the query again on its own when one of those failures clears.
- `generate` carries a template literal, alone or in a union with string literals such as `` "root" | "trash" | `node-${string}` ``, as the one schema the module's imports export whose `Type` has exactly those members, also inside `Schema.NullOr` and `Schema.optionalKey`, and refuses it with the union to export when no schema or more than one matches. A union of a branded type with literals, such as `ItemId | "none"`, is refused the same way unless one exported schema has exactly that union as its `Type`.
- `vite build` prerenders an application's marketing pages. When `src/client/prerender.ts` exports `prerender = prerenderPages(...)` from `@shivaedev/react/client/prerender.ts`, the plugin bundles it for Node after the browser bundle is written, then writes each page into a copy of the built `index.html` under `dist/prerendered`, with a `manifest.json`. A marketing page that breaks a rule fails the build and names the route. The bundle imports `effect`, `react` and `react-dom` from the application, so `@shivaedev/build` gains no dependency on `@shivaedev/react`.

### Fixed

- `generate` carries the application's own alias of a brand, such as `type Price = { cents: number } & Brand.Brand<"Price">`, as the exported schema whose `Type` it is assignable to and from, such as `Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Price"))`. Before, it refused such an alias with "export one schema for the brand Price", though that schema was exported. An alias whose fields differ is still refused with the brand's name, and two equivalent exported schemas are still refused with both names.
- `generate` carries a brand over an object or `unknown`, such as `Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("StoredComputed"))`, `Schema.Unknown.pipe(Schema.brand("Blob"))` or `Schema.Struct({ ... }).pipe(Schema.brand("Price"))`, as the one schema the module's imports export for it, and refuses it with the brand's name when none or more than one matches. It wrote a struct with an `"~effect/Brand"` field for these brands instead, a wire that type-checked but never encoded a real value.

## 0.14.5 - 2026-12-07

### Changed

- Update `@shivaedev/quality` from 0.88.0 to 0.89.0.

## 0.14.4 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.14.3 - 2026-12-07

### Changed

- Update `@shivaedev/quality` from 0.86.0 to 0.87.0.

## 0.14.2 - 2026-12-07

### Changed

- Update `@shivaedev/quality` from 0.85.0 to 0.86.0.

## 0.14.1 - 2026-12-07

### Changed

- `appViteConfig`'s dev server sets Vite 8.4's `server.fs.strict: "extended"`, so it also refuses a module that a plugin resolves to a file outside Vite's allowed paths. An application whose plugin loads such a file adds its folder to `server.fs.allow` in its own `vite.config.ts`.

### Fixed

- The development server of `appViteConfig` forwards `/_platform` to the application host, so browser error reports and trace exports reach it during development.

## 0.14.0 - 2026-12-07

### Breaking

- The `vite` peer moves from 8.3.8 to 8.4.0. Install `vite@8.4.0`.

## 0.13.0 - 2026-12-07

### Changed

- The generator writes its files with Effect's `Codegen` module instead of its own code builder. A file whose imports share no name is written byte for byte as before. When two imports share a name, the one the file uses first keeps it and the other takes the suffix `1`, not `2`, so such a file is rewritten once on the next run. An import line that names both types and values lists them in the order of their names.

### Fixed

- A struct field, operation or rejection named `__proto__` is written as the computed key `["__proto__"]`, so the generated object holds it instead of taking its value as the object's prototype.

### Breaking

- `@shivaedev/build/code.ts` and `@shivaedev/build/importNames.ts` are removed. The plans that `emit` and `emitList` take hold Effect's `Codegen.Import` values, and `formCode` builds a `Codegen.Fragment` in a `Codegen.Module`. These were the generator's internals: write generated TypeScript with `Codegen` from `effect` instead.

## 0.12.3 - 2026-12-06

### Changed

- Update `@shivaedev/heavy-lock` from 0.11.6 to 0.11.7.
- Update `@shivaedev/quality` from 0.84.6 to 0.84.7.

## 0.12.2 - 2026-11-22

### Changed

- Update `@shivaedev/quality` from 0.84.5 to 0.84.6.

## 0.12.1 - 2026-11-22

### Fixed

- Two `generate` runs that overlap on one project over the same sources both succeed and leave what one run writes, such as two `prepare` scripts that generate at once during an install. Before, one of them, whether a `generate`, a test run's global setup or a type check, could die with `NotFound` for a path under `src/generated`, from `FileSystem.readDirectory` when it met the other run's temporary folder after that run removed it, or from `FileSystem.stat` or `FileSystem.remove` when the other run had already removed a leftover generated file, and it passed on a rerun. Any other failure to list, read or remove a file under `src/generated` still stops `generate`.

## 0.12.0 - 2026-11-22

### Breaking

- The bundle check finds `@shivaedev/contract`'s `defineModule.ts` and `operation.ts` and `effect/sql` as each folder of the browser's module graph resolves them, as well as from the project's root. Before, it resolved them from the root alone, so when a workspace package brought its own contract or Effect and the root resolved none, its module files, operation files and SQL repositories reached the browser bundle without a failure. A build that passed with such a package now fails with the import chain to that file. To migrate, import the module's generated client in the browser instead, as for a file of the application itself.
- `ServerMarkers.defineModule` and `ServerMarkers.sql`, read by `serverCodeIn` from `@shivaedev/build/serverCode.ts`, are now sets: every id `@shivaedev/contract/defineModule.ts` resolves to, and every folder `effect/sql` resolves into. A caller that builds the markers itself passes `new Set([id])` where it passed `Option.some(id)`, and an empty set where it passed `Option.none()`; `buildPlugin`, `appViteConfig` and `bundleCheck` need no change.

## 0.11.1 - 2026-11-21

### Changed

- Update `@shivaedev/quality` from 0.84.3 to 0.84.4.

## 0.11.0 - 2026-11-21

### Breaking

- `generate` refuses an exported object under a `server` folder that carries a registration part, such as `export const usage = { admin }` or `{ queues, workers }`, and is not written `satisfies AppModule`, with a message naming the file, the export and the part. Before, such a registration outside a module's `server/registration.ts` was left out of the server's module list without a word, so its admin page, queue or worker was missing at run time. The parts are read from `AppModule`'s own type in the installed `@shivaedev/server`, also when an older version declares it as one interface. When `@shivaedev/server` resolves but its `AppModule` file declares no `AppModule` with a property every form of registration may carry, `generate` stops with a message that names that file and says to install `@shivaedev/server` and `@shivaedev/build` from the same Platform release. A build that passed with such an object now fails. To migrate, write `satisfies AppModule` after the object when it is a registration; when it is not, rename its key or stop exporting it.

## 0.10.1 - 2026-11-21

### Changed

- Update `@shivaedev/heavy-lock` from 0.11.4 to 0.11.5.
- Update `@shivaedev/quality` from 0.84.2 to 0.84.3.

## 0.10.0 - 2026-11-21

### Fixed

- The bundle check calls a module an operation file only when it takes `query` or `command` from `@shivaedev/contract/operation.ts`, read from the module's code as the bundler holds it, so a contract that imports only `stream`, such as the host's own `HostVersion`, is no longer one, and a browser bundle that uses `@shivaedev/react`'s `deployUpdate` builds with the check on. A namespace import, a dynamic import or a re-export of `operation.ts` still counts as taking `query` and `command`, and a file that re-exports either is an operation file itself. A module whose code names `operation.ts` in no import or export statement, such as a CommonJS `require()`, counts as taking both, and one whose code the check cannot read fails the build with its name.

### Breaking

- `serverCodeIn` from `@shivaedev/build/serverCode.ts` reads which names each module takes from `@shivaedev/contract/operation.ts` from the new required `BundleModule.fromOperation`, and `ServerMarkers.operation` is removed. A caller that builds the graph itself drops `operation` from its markers and passes, for each module, the names it imports or re-exports from `operation.ts`, with `"query"` and `"command"` for a namespace import, a dynamic import, a re-export of everything or an import it cannot read; `buildPlugin`, `appViteConfig` and `bundleCheck` need no change.
- An `oldFormFolders` entry whose folder holds only contracts that import `stream` and no `query` or `command` excuses nothing now, so a build that passed fails and names the entry. Remove that entry: the bundle check accepts those contracts without it.

## 0.9.2 - 2026-11-21

### Changed

- Update `@shivaedev/quality` from 0.84.0 to 0.84.1.

## 0.9.1 - 2026-11-21

### Changed

- `generate` lists a registration that serves no RPCs, such as `{ admin } satisfies AppModule`, in the server's module list, and refuses an exported object without `satisfies AppModule` that names `group` and `handlers`, names `module` beside another registration part such as `services` or `migrations`, or names a module by reference alone under a `server` folder.

## 0.9.0 - 2026-11-21

### Fixed

- `generate` refuses an operation whose `run` returns a mapped type that takes its keys through a type parameter and ends with neither properties nor an index signature, such as `Counts<Letter>` with `type Counts<K extends string> = { [P in K]: number }` and `Letter = ("a" | "b") & Brand<"Letter">`, a generic interface's member such as `Box<Letter>["counts"]`, or `type LetterCounts = Record<Letter, number>`. TypeScript keeps no property for a branded literal key, so the wire wrote an empty struct and dropped every value.

### Breaking

- The keys of such a type cannot be read, so `generate` now also refuses the empty ones that generated `Schema.Struct({})` before: `Counts<never>`, an empty `Omit` such as `Omit<{ readonly a: number }, "a">`, a `Record<never, V>` behind the application's own alias such as `type NoKeys = Record<never, number>`, and Effect's `Record.ReadonlyRecord<never, V>`. A build whose operation returns one of them now fails. To migrate, return `{}` for an object meant to be empty, or a record keyed by `string` or a string brand.

## 0.8.1 - 2026-11-21

### Fixed

- `generate` refuses an operation whose `run` returns a mapped type the application writes over branded literal keys, such as `{ [L in Letter]: number }` with `Letter = ("a" | "b") & Brand<"Letter">`, also behind `Partial`, `Readonly` or `Required`, with the message a `Record` over such keys gets. TypeScript keeps no property for those keys, so the wire wrote an empty struct and dropped every value.

## 0.8.0 - 2026-11-21

### Added

- `generate` maps a branded type `run` returns, including a branded template literal, to the one exported schema in the module's imports whose `Type` is that type, imported from its module, and a record keyed by a branded string to `Schema.Record` over that schema, checked with `Schema.isPropertyNames` so a key that fails the brand fails the encoding instead of being dropped. No fitting schema, or more than one, is refused with the brand's name, and a record keyed by a branded number is refused.
- `generate` maps Effect's `Schema.Json` and `Schema.JsonObject` to the schemas of the same names and `Schema.JsonArray` to `Schema.Array(Schema.Json)`, and `string` or `number` with `boolean`, `true` or `false` to `Schema.Union`. `string | number` and `string | bigint` stay refused, because a NaN or infinite number and a bigint travel as strings, and so does a `Partial` record, whose values may be `undefined`.
- The Vite plugin, `appViteConfig` and the Vitest global setup take the nearest folder at or above Vite's or Vitest's root that holds a `tsconfig.json` as the project, so an application whose root is a folder inside the package, such as `src/client`, gets generation, watching and the bundle check with no option. The bundle check names files and reads `oldFormFolders` entries from that project folder.

### Fixed

- `generate` refuses a `Record`, also behind `Partial`, `Readonly` or `Required`, whose keys include a branded literal such as `("a" | "b") & Brand<"Letter">`. TypeScript keeps no property for such a key, so the wire wrote an empty struct and dropped every value under it.

### Breaking

- The Vite plugin, the Vitest global setup and the `generate` command refuse a `tsconfig.json` that holds no files of its own, only references to other projects, instead of finding no module. A package with such a `tsconfig.json` that passed before, because it defines no module and uses the plugin only for the bundle check or runs `generate --check`, now fails. To migrate, run from the package that holds the modules, or give that package a `tsconfig.json` that includes them.

## 0.7.1 - 2026-11-21

### Changed

- Update `@shivaedev/quality` from 0.83.3 to 0.83.4.

## 0.7.0 - 2026-11-21

### Added

- a key may be declared in the operation's own file, beside the operation that reads or invalidates it. The generator refused such a value before, because it copied keys into the generated file.

### Breaking

- the generated browser contract no longer copies a query's `reads` or `readsCollections` or a command's `invalidates`, `OperationFacts` in `facts.ts` drops its `reads`, `readsCollections` and `invalidates` fields, and `PlannedOperation` in `emit.ts` drops its `members` field. A changed `reads` or `invalidates` leaves the generated file as it is, and `generate` reports it `current`.

## 0.6.0 - 2026-11-21

### Added

- `shivaedev-build generate` also writes the client's module list to `src/generated/client/modules.ts`: every exported `clientModule(...)` call, with `clientModule` imported from `@shivaedev/react/client/module.ts` by name or through a namespace, one import each, in the order of their files' paths. Test files and `test-support` folders are left out, and an exported `clientModule(...)` under a `server` folder, or a module's `client/module.tsx` or `client/admin/module.tsx` that exports no client module, stops `generate` with the file and the fix. The dev server's plugin writes the list again when a client module file appears or changes.

## 0.5.2 - 2026-11-21

### Changed

- Update `@shivaedev/quality` from 0.83.0 to 0.83.1.

## 0.5.1 - 2026-11-21

### Changed

- Update `@shivaedev/quality` from 0.82.1 to 0.83.0.

## 0.5.0 - 2026-11-21

### Added

- `shivaedev-build generate` also writes the server's module list to `src/generated/server/modules.ts`: every registration written `satisfies AppModule` from `@shivaedev/server/AppModule.ts`, imported by name or through a namespace and exported as `export const` or through a separate `export { ... }`, one import each, in the order of their files' paths, as `export const modules = [...] as const`. Registrations in `test-support` folders and test files are left out. `--check` reports the list missing or stale, and the dev server's plugin writes it again when a registration file appears or changes, so a module created while the dev server runs is served without a restart.

### Breaking

- `generate` now refuses three registration shapes the server's module list would leave out, on every run and also in an application that still lists its modules by hand, naming the file and the fix, and the list keeps its last content: an exported registration typed `: AppModule` or cast `as AppModule`; an exported object naming `module`, or `group` and `handlers`, and its `services` without `satisfies AppModule`; and a `server/registration.ts` under the project's `modules` folders that exports something but no registration the list finds, such as one built by a function call. To migrate, write `satisfies AppModule` after the exported registration's object, with `AppModule` imported from `@shivaedev/server/AppModule.ts`, and export the registration from its module's `server/registration.ts` as that const.

## 0.4.0 - 2026-11-21

### Breaking

- import from `@shivaedev/build/appViteConfig.ts` instead of `@shivaedev/build/adapters/appViteConfig.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/copiedCode.ts` instead of `@shivaedev/build/adapters/copiedCode.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/failuresOf.ts` instead of `@shivaedev/build/adapters/failuresOf.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/isReadonlyProperty.ts` instead of `@shivaedev/build/adapters/isReadonlyProperty.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/moduleCalls.ts` instead of `@shivaedev/build/adapters/moduleCalls.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/moduleFacts.ts` instead of `@shivaedev/build/adapters/moduleFacts.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/objectForm.ts` instead of `@shivaedev/build/adapters/objectForm.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/operationFacts.ts` instead of `@shivaedev/build/adapters/operationFacts.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/serverOnlyPath.ts` instead of `@shivaedev/build/adapters/serverOnlyPath.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/typeReading.ts` instead of `@shivaedev/build/adapters/typeReading.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/unionForm.ts` instead of `@shivaedev/build/adapters/unionForm.ts`, which moved out of `adapters/`.
- import from `@shivaedev/build/wireForm.ts` instead of `@shivaedev/build/adapters/wireForm.ts`, which moved out of `adapters/`.

## 0.3.5 - 2026-11-20

### Changed

- Update `@shivaedev/quality` from 0.81.0 to 0.81.1.

## 0.3.4 - 2026-11-20

### Changed

- Update `@shivaedev/quality` from 0.80.0 to 0.81.0.

## 0.3.3 - 2026-11-20

### Changed

- Update `@shivaedev/quality` from 0.79.0 to 0.80.0.

## 0.3.2 - 2026-11-20

### Changed

- Update `@shivaedev/heavy-lock` from 0.11.3 to 0.11.4.
- Update `@shivaedev/quality` from 0.78.6 to 0.79.0.

## 0.3.1 - 2026-11-20

### Changed

- Update `@shivaedev/quality` from 0.78.5 to 0.78.6.

## 0.3.0 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

### Breaking

- `generate` refuses an operation whose `run` success holds a `Redacted` anywhere, including in a field of an exported Schema or Model class that it used to write into the wire by name. Such a class, for example a stored row with a `Model.Sensitive(Schema.RedactedFromValue(...))` field, sent its value to the browser in plain text. The refusal names the field's path and says the field never leaves the server. Return a public shape of the row instead, such as `{ id: row.id, owner: row.owner }`. Payloads may still carry a `Redacted`.

## 0.2.3 - 2026-11-19

### Changed

- Update `@shivaedev/quality` from 0.78.3 to 0.78.4.

## 0.2.2 - 2026-11-18

### Changed

- Update `@shivaedev/quality` from 0.78.2 to 0.78.3.

## 0.2.1 - 2026-11-18

### Changed

- Update `@shivaedev/quality` from 0.78.1 to 0.78.2.

## 0.2.0 - 2026-11-18

### Added

- `buildPlugin` and the fourth argument of `appViteConfig` take `oldFormFolders`, a list of folders, as paths or globs from the project's root, whose features are still on the old operation form. A file under a listed folder may import `query` or `command` and reach the browser bundle; the bundle check still follows its imports, so server code reached through it fails the build, and so does an old-form contract in a folder that is not listed. An application that set `bundleCheck: false` only because of its old-form contracts can list their folders instead and keep the check on for the features it has moved to `defineModule`. An entry whose folder the bundle no longer imports an old-form file from fails the build and names the entry. The option is temporary and goes away with the old operation form.
- `bundleCheck` from `@shivaedev/build/adapters/bundleCheck.ts` takes the same list as an optional second argument.

### Breaking

- `serverCodeIn` from `@shivaedev/build/serverCode.ts` reads `oldFormFolders` from its options and from each `BundleModule`. A caller that builds the graph itself passes `oldFormFolders: []` in both places; `buildPlugin`, `appViteConfig` and `bundleCheck` need no change.

## 0.1.1 - 2026-11-11

### Changed

- The README's examples name a module file after its export, as in `src/modules/notes/Notes.ts` and `#generated/modules/notes/Notes.ts`, and import operations from the module's `server/` folder, as applications write them.

### Fixed

- Generating no longer leaves an empty `.<file>.XXXXXX` folder beside every file it writes, under `src/generated` and in `node_modules/.cache/@shivaedev/build`. Each write still replaces the file in one rename, and its temporary folder is removed when the write ends, also when it fails or is interrupted. Folders left by earlier versions stay until you delete them.

## 0.1.0 - 2026-11-11

### Added

- The package is published. `appViteConfig` from `@shivaedev/build/adapters/appViteConfig.ts` and `appTestConfig` from `@shivaedev/build/adapters/appTestConfig.ts` give an application its Vite and Vitest configuration with the generator built in: `vite build` and the dev server generate first, and Vitest generates in its global setup before any test file loads.
- `appViteConfig` runs the bundle check by default, so a build whose browser bundle reaches server code fails; its fourth argument names server-only packages with `serverOnly`. An application whose browser still imports old-form contracts or operation files passes `{ bundleCheck: false }`. The option is temporary: it exists for applications still on the old operation form and goes away with that form.
- The `shivaedev-build` command runs from source inside a workspace before any build.
