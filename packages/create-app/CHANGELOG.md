# Changelog

## 0.70.0 - 2027-01-02

### Breaking

- `create-app update` stops at an app that has `src/client/main.tsx` and changes nothing. Move its screens to Effect UI with the packages it has, delete that file, and update then.

## 0.69.10 - 2027-01-02

### Changed

- Publish internal changes that other packages of this release build on.

## 0.69.9 - 2027-01-02

### Changed

- Update `@shivaedev/sql` from 0.82.0 to 0.82.1.

## 0.69.8 - 2027-01-02

### Changed

- A new app runs its jobs in the web server, so it pays for one service on Railway in place of two. An app that already has a worker and wants to keep it takes back the changes of `create-app update` in `src/server/app.ts`, `.railway/project.ts` and `src/test-support/startHost.ts`.
- The stories of a new app start it with `startHost` from `src/test-support/startHost.ts`, and `host.jobs` runs its jobs. `create-app resource` writes that import, so rename `src/test-support/host.ts` in an older app.

## 0.69.7 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.81.2 to 0.81.3.

## 0.69.6 - 2027-01-01

### Fixed

- An update moves an app from a preview of a library, such as `8.0.0-rc.1`, to its release `8.0.0`.

## 0.69.5 - 2027-01-01

### Changed

- A new app's instructions say that `pnpm format` also names the findings it cannot repair.

## 0.69.4 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.80.1 to 0.81.0.

## 0.69.3 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.80.0 to 0.80.1.

## 0.69.2 - 2027-01-01

### Changed

- Update `@shivaedev/sql` from 0.79.1 to 0.80.0.

## 0.69.1 - 2027-01-01

### Changed

- The `AGENTS.md` of an app says to run no tests before an update, because CI has tested the last commit. So does the README of `@shivaedev/platform`.
- `create-app update` says when it keeps the name of your database's disk, and when the new name is right for you.
- `create-app update` says to repeat only the failed test files while you repair them, because the full run is the slowest step.
- `create-app update` also lists a breaking change of one package that takes away what your app imports from another.
- `create-app update` also lists breaking changes that name nothing in your code, such as a step for the owner before the next store build, and those about a function that stays while something beside it went.
- `create-app update` also lists a breaking change that takes away an option your app still passes, and one in which a package such as `build` speaks of what another exports to your app.

### Fixed

- `create-app update` corrects your documents' links to Platform's guides, which moved from `docs/framework` to `packages/platform/docs` in 0.119.0.

## 0.69.0 - 2027-01-01

### Added

- `create-app update` rewrites your imports of what moved to another module, and names an import that is gone without a breaking change that says so.
- `create-app update` runs `pnpm format` and `pnpm lint` once the types pass.
- An app with React screens that is older than create-app 0.67.4 gets the screens of that last starter with React.

### Changed

- `create-app resource` stops in an app with React screens, where it wrote pages for Effect UI that do not compile.
- `create-app update` shows each type error once with its places, and what causes others first.
- `create-app update` names the documents of your app, such as `AGENTS.md`, that speak of a name that is gone.
- `create-app update` stops when pnpm could not install the new packages, and says how to undo it.
- A new app checks its colors with platform's story kit and has no file for it.

## 0.68.1 - 2027-01-01

### Changed

- The `CLAUDE.md` of an app sends agents to the documentation in `node_modules` and names the commands for an update and for a new module.
- Pages of a new app and of `resource` start closer to the menu on a phone.
- The `CLAUDE.md` of an app names the limits of the lint, such as the length of a file and the libraries that Platform replaces, so that an agent knows them before it writes.
- The `CLAUDE.md` of an app says to mark the owner or the group in each model, and what the compiler then refuses.
- The `CLAUDE.md` of an app takes its examples from books, so they still hold when the notes are deleted, and says that the singular of a folder's name counts as a repeat.

### Fixed

- A new app no longer lowers PostgreSQL's `max_connections` to 50. During a busy deployment the old and the new web server and worker may open 80 together, and then pages and sign-ins fail. An app with a separate worker that set `"50"` sets `"100"` and restarts PostgreSQL once.
- `create-app update` keeps the name of your database's volume in `.railway/project.ts`. Since 0.67.3 an app made before then got a new name, and applying that gives the database a new, empty disk. If you updated since, compare the name with `railway config pull --json` before you apply.
- New apps, and the resources that `create-app` adds, come with the index on the person whose rows they are.

## 0.68.0 - 2026-12-31

### Added

- A page is one file. `create-app resource bookmarks` writes the page with its form, its list and its story, and tells you the line that links it in the menu.

### Changed

- After an update, the breaking changes that took away a name your app still uses come first, and those that only took away names it never used are left out.

### Breaking

- `pnpm create @shivaedev/app` makes an app whose screens are drawn with Effect UI, without React. An app with React screens stays as it is: `update` leaves its screens alone and still brings the server's changes and newer packages.

## 0.67.4 - 2026-12-31

### Changed

- Update `@shivaedev/sql` from 0.78.2 to 0.78.3.

## 0.67.3 - 2026-12-31

### Fixed

- a new app's Railway description names the database's disk `postgres-volume`, as Railway does. With the old name, the first apply left a second, empty disk.

## 0.67.2 - 2026-12-31

### Fixed

- `update` also raises Platform's CI workflow in an app without `.create-app.json`. Such an app kept the commit it once started with, so it never got the faster CI.

## 0.67.1 - 2026-12-31

### Changed

- An app's CI starts PostgreSQL on the machine's own network. As a service of the job, its port passed every statement through one more process, which made the tests about a sixth slower.

## 0.67.0 - 2026-12-31

### Added

- A new app has PostgreSQL log each query that takes over a second or waits that long for a lock, without its values. An existing app adds `log_lock_waits`, `log_min_duration_statement` and `log_parameter_max_length` to its `postgresSettings`.

## 0.66.2 - 2026-12-31

### Changed

- `create-app resource` says what to do when `pnpm dev` is running and has made the table already.

## 0.66.1 - 2026-12-31

### Changed

- A new app's `AGENTS.md` says how to find a file whose name leaves out the words of its folders. `create-app update` brings the line to existing apps.

## 0.66.0 - 2026-12-31

### Added

- A new app takes no version of a package before it is 7 days old, to be safe from hacked releases. `create-app update` adds the same `minimumReleaseAge` to your app if it has none, and replaces younger versions in its lockfile with older ones that it names. Packages of `@shivaedev` and TypeScript are exempt.
- `create-app update` also works in an app that create-app did not make: it raises the packages, runs the checks and lists the breaking changes that concern the app.
- `create-app update` raises the libraries that you added for a package of the framework, such as `@better-auth/oauth-provider` or a Capacitor plugin, to the version that the package asks for.

### Changed

- A new app's story about the Administration link no longer fails when you add a page to the menu, and `create-app` no longer prints git's list of files.
- `create-app resource` writes a test kit of 33 lines instead of 86, and two stories about who may read what instead of five.
- After a typecheck that finds more than 30 errors, `create-app update` prints only those that can cause the others.
- A failed typecheck in `create-app update` shows one line per error and at most 30.

## 0.65.13 - 2026-12-31

### Changed

- `create-app resource` keys its table by `["id", "userId"]`, so code that reads, changes or deletes a row without saying whose it is does not compile. Modules that you have stay as they are. To get the same there, pass `idColumn: ["id", "userId"]` to `makeRepository`, and give the `collection` the id `Schema.String`.

## 0.65.12 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.65.11 - 2026-12-31

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.10 - 2026-12-31

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.9 - 2026-12-31

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.8 - 2026-12-31

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.7 - 2026-12-31

### Changed

- The forms of a new app and of a generated resource name `method="post"`.

## 0.65.6 - 2026-12-30

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.5 - 2026-12-28

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.4 - 2026-12-26

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.3 - 2026-12-26

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.2 - 2026-12-26

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.1 - 2026-12-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.65.0 - 2026-12-25

### Added

- `update` prints the breaking changes since your version that name something your app imports, each with the files that import it. It also says how many there are in total, because an entry about a setting of your deployment can only be found in the changelog.
- `update` names the files where it brought a `[Placeholder]` text of the starter, so none reaches the people who use your app.

### Changed

- The `AGENTS.md` of a new app says how files are named, before Quality refuses the first one.
- When the setup of a new app fails, the message also says to commit the app after the second try. `create-app update` needs that commit.
- `update` merges `package.json` and the catalogs in `pnpm-workspace.yaml` setting by setting, so a package or a script that you added no longer conflicts with the starter's next to it. A conflict there stopped pnpm, and the update could not install or check anything. What you changed stays, a version only goes up, a pin that nothing refers to goes, and the update prints each setting where the starter now has something else.
- `package.json` of a new app names `src/client/ui/*.tsx` as one entry under `quality.toolOwned`, so a component you add with shadcn needs no entry.

### Fixed

- `pnpm ready` passes after you remove the notes as the README of a new app describes. It failed because the README still named a file that it told you to delete.
- `update` keeps a starter file that your own code imports, such as `src/client/ui/switch.tsx`, after the starter has dropped it. It deleted the file, and the typecheck failed.

## 0.64.0 - 2026-12-25

### Added

- A new app has a `NativeSelect` that looks like its inputs, in `src/client/ui/native-select.tsx`.
- A new app brings an icon and a mark of 1024x1024 pixels in `native/`, so a phone app can be built from the first day.

### Changed

- On a phone, a new app's header is one row with a Menu button, however many pages the app has.
- While a page loads, a new app shows a thin line at the top. The text that stood there pushed the page down and up again.

## 0.63.0 - 2026-12-25

### Added

- A note that arrives from another device lights up in the list of a new app.

### Changed

- After a merge, an app's CI on `main` takes over the reports of the pull request's run when that run passed with exactly the same files, and ends within seconds instead of testing them again. `ci.yml` needs `actions: read` beside `contents: read` under `permissions`; `create-app update` adds it together with the new workflow commit. The upload is now called `coverage-tests-<hash of the tested files>` instead of `coverage-tests`.
- A new app shows a failed read with space and a real Retry button. The look is in `src/client/QueryFailure.tsx`.
- `startWorker` of a new app's stories has `timePasses`, for a story about a reminder or another delayed job.

## 0.62.1 - 2026-12-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.62.0 - 2026-12-25

### Changed

- `update` runs `pnpm skills:sync`, so lint no longer fails until you do.
- The browser tab and the mails of a new app carry the app's name. They said "Notes".
- `create-app resource` says to shape the table before `pnpm dev` applies it.
- The README says how the test kit of a module moves when it no longer compiles after an update.

### Fixed

- `update` never deletes a migration. The next one took its number, which every database that had run the old one refused.
- The pages in the stories of a new app run on the story's clock, so `TestClock.adjust` reaches the retry of a query. An existing app gets this with its update.

### Breaking

- A new app no longer starts with `select.tsx`, `switch.tsx`, `tabs.tsx` and `textarea.tsx` in `src/client/ui`, which nothing in it used. `create-app update` deletes each one your app has not changed. If a screen imports one, bring it back with `git checkout HEAD -- src/client/ui/<name>.tsx` before you commit the update, and keep its entry under `quality.toolOwned` in `package.json`. To add one later, run `pnpm dlx shadcn@latest add <name>` and add that entry.

## 0.61.2 - 2026-12-25

### Changed

- The import of the notes example lets a failed outside call through, because the host answers it.

## 0.61.1 - 2026-12-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.61.0 - 2026-12-24

### Added

- The catalog of a new app names `@better-auth/oauth-provider` at the version of `better-auth`, so `pnpm add` for a connected agent takes the one that fits.

### Changed

- The start page of a new app without a page of its own greets the signed-in person by name. It offered to sign in again.
- An enabled button of a new app shows the hand.
- `startWorker` of a new app's stories takes replacements, as `startHost` does.
- Somebody who followed an invitation reads that on the sign-in page of a new app.
- `pnpm typecheck` in a new app runs `generate` first, so it checks the code that your operations have now. An existing app gets this with `"typecheck": "pnpm generate && …"` before its own command.

## 0.60.8 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.60.7 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.60.6 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.60.5 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.60.4 - 2026-12-24

### Changed

- An install in a new app no longer ends with a list of packages whose agent skills await approval, because `shivaedev-skills` brings the skills. An existing app gets the same with `skills: { dirs: [] }` in `pnpm-workspace.yaml` and pnpm 12.30 or later.

## 0.60.3 - 2026-12-24

### Changed

- A new app starts with 19 stories instead of 29, so its tests run faster. The stories about the ready account page and the sign-in with Google stay in Platform.
- An app that updates loses `src/test-support/account.ts` and the `accountRows` verb. A story that uses them opens the account page with `appScreen({ account, route: "/account" })` and reads its rows with `controlTexts("section button[aria-label]")`.
- `create-app resource` prints only the two commands that are left to run, `pnpm format` and `pnpm dev`.
- The fields of a new app stay quiet when somebody only passes through them.
- The `index.html` of a new app has a description to fill in, which a shared link to any page shows.

### Fixed

- The sign-up page of a new app no longer says "Sign in to your app."
- The README of a new app no longer tells you to add a package that `@shivaedev/platform` already brings, which made `pnpm lint` fail. It is also much shorter.

## 0.60.2 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.71.0 to 0.72.0.

## 0.60.1 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.60.0 - 2026-12-24

### Added

- `create-app resource` also writes a form with the title field and puts a link to the page into the menu. Its story adds an item through the form.
- `startWorker()` in the stories of a new app can start a daily job with `trigger(YourSchedule)`, and knows the app's address, so a story reads a mail with a link in it.
- A new app is ready for the phone guide of `@shivaedev/native`: `makeAuth` takes the phone's `credential`, and the page and its notices keep clear of a phone's clock, notch and home bar.
- A new app has an icon for its mails at `public/app-icon.png`.

### Changed

- The default button of a new app is 44 pixels high on a phone and 36 on a computer, with 14 pixel text, and the main button of the sign-in form takes the full width.
- The pages of a new app, and the page that `create-app resource` writes, have their own names in the browser tab.

### Fixed

- The menu of a new app has space between its links and stands above the page's content. It holds Home, Administration, Your account and Sign out beside your modules' links, on every page, and shows only to people who are signed in.
- `create-app resource` uses the release that made the app, so the new files compile also right after a newer release.
- The worker of a new app on Railway gets `PUBLIC_URL`, so its error and feedback mails can link to the app.

## 0.59.17 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.16 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.15 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.14 - 2026-12-24

### Changed

- Update `@shivaedev/sql` from 0.70.0 to 0.70.1.

## 0.59.13 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.12 - 2026-12-24

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.11 - 2026-12-23

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.10 - 2026-12-23

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.9 - 2026-12-23

### Changed

- `create-app resource` says when the app comes from another release than the files it adds, and how to update.

### Fixed

- `create-app update` no longer brings files of the notes example back into an app that has removed it, and the README of a new app names everything that goes with the example.

## 0.59.8 - 2026-12-23

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.7 - 2026-12-23

### Changed

- the `AGENTS.md` of a new app is a third shorter: it leaves out what `pnpm lint` reports anyway and what the README says. It shows `useClient` and `useAuth`, with which a component gets its client and the sign-in actions. It now says that a command needs `invalidates` only for a write that no repository sees.
- `create-app update` gives an existing app the shorter `AGENTS.md`. Sections and sentences of your own stay. If you changed a paragraph that is now shorter or gone, Git shows a conflict in this one file, and you choose.
- a new resource's screen gets its client with `useClient`.

## 0.59.6 - 2026-12-23

### Changed

- `create-app resource` writes story kits without a `clock` line.

## 0.59.5 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.1 to 0.68.2.

## 0.59.4 - 2026-12-23

### Changed

- Generated apps use the latest released starter dependencies.

## 0.59.3 - 2026-12-23

### Changed

- Update `@shivaedev/sql` from 0.68.0 to 0.68.1.

## 0.59.2 - 2026-12-23

### Changed

- a new app has one entry file in place of eight.
- the notes example of a new app lists its job once, and `producer.ts` is gone.

## 0.59.1 - 2026-12-23

### Fixed

- the public pages of a new app fit on a phone, where the page was wider than the screen and cut off the theme menu.
- the link "Administration" above the notes shows only for people who may open an admin page. Before, everybody saw it, and most came to "Page not found".
- "Delete note" asks before it deletes. Before, the first press deleted the note.

## 0.59.0 - 2026-12-23

### Added

- a failed screen story in a new app shows what stands in the fields of the page.
- In a new app, a person who forgot their password asks for a new link at `/forgot-password`, which the sign-in page links to. A reset link that has expired or was already used says so and leads there.
- The account page of a new app changes the password. The person stays signed in, and their other devices are signed out.

### Changed

- A new app is ready sooner, because `create-app` no longer checks the whole app to prune a Quality baseline that is always empty.
- The sign-in, sign-up and password forms of a new app use the commands of `accountClient` and one `TextField` with label, input and error.
- The `pnpm-workspace.yaml` of a new app is shorter. The override for `@effect/platform-node-shared`, the trust exception for `semver@6.3.1` and the build approval for `esbuild` are gone, because no dependency of a new app needs them any more. An existing app on Effect 4.2 can delete the override too.
- A new app starts its page with `startClient`.
- the story kit that `create-app resource` writes takes its people from `host.signedIn(name)` and `host.visitor()`. An older app adds `signedIn` to its `src/test-support/host.ts` by starting the host with `startedHost`.
- `pnpm typecheck` in a new app runs `tsc` with two type checkers instead of four, which uses about half the processor time and a third less memory on a large app. In an existing app, add `--checkers 2` to the `typecheck` script.

### Fixed

- In a new app, the dialog that deletes an account no longer keeps the typed password after it is closed.
- `notices()` in the screen verbs of a new app also reads the notice of a success, which has the role `status`.

## 0.58.0 - 2026-12-23

### Changed

- `pnpm add` in a generated app writes the package's exact version into the catalog and `catalog:` into `package.json`, as Quality asks.
- `pnpm add --save-catalog-name=framework @shivaedev/<name>` adds another piece of Platform to the pins that `create-app update` raises.
- In a new app, a story whose worker runs a job that crashes fails with the job's error. `startWorker()` sends its emails to a story's `inbox()` instead of logging them. The app's story kit can run the worker with `workerFinishesJobs()` and read a person's emails with `emailsTo(name)`.
- A new app gets the `worth-it` skill, and its `AGENTS.md` says when a guard or a test is left out.
- The command writes only the catalog pins that the new app references.
- `update` sets the pins of the `framework` catalog itself, so they no longer conflict: it raises each one to the release's version, keeps a newer one, adds the ones the starter starts to use and removes the ones that no manifest references.
- A printed command quotes only the words that a shell would split or change.

### Breaking

- The CI workflow of a generated app now calls Platform's `app-ci.yml`, at the commit of the release that the app was made or updated with. Its check is called `ci / CI` instead of `CI`, so a branch rule that requires `CI` must name `ci / CI` in the same step in which you merge the new `ci.yml`. An app on another runner sets `runner`; every other setting is the same for all apps. The Actions settings of the app's repository must allow reusable workflows from public repositories.

## 0.57.0 - 2026-12-22

### Changed

- a new app declares its queues once, on the server, and has no `src/admin/foundation.ts`. The notes example goes with its folder.
- A new app has no `tooling/` folder. Its scripts call `heavy-lock -- vitest-rerun`, `heavy-lock -- tsc --noEmit` and `heavy-lock -- sh -c '…'` directly. An existing app can do the same and delete its `tooling/heavy.ts` and `tooling/test.ts`.
- the screen of a generated resource says why its list could not be read and offers Retry, where it showed "Loading…" for ever.

### Fixed

- In a new app, the text of a red button, badge or notice is readable in the dark theme and under the pointer. Before, a red button on a dark card reached a contrast of 3.8:1 where 4.5:1 is the minimum. An existing app sets `--destructive: light-dark(#991b1b, #fca5a5)` in its `main.css`.
- An app with a resource from `create-app resource` can delete accounts and export their data again. Before, deleting an account answered "Something went wrong. Try again." and the app's own `pnpm ready` failed. In an app that already has such a resource, import `owner` from `@shivaedev/sql/owner.ts` in the resource's `server/Repository.ts` and change its field to `userId: owner(bucket(Schema.String))`.

## 0.56.0 - 2026-12-22

### Changed

- `create-app update` asks Git once for the hashes of all starter files instead of once per file.
- `create-app` no longer refuses the folder names `node_modules` and `favicon.ico` or names longer than 214 characters.

### Breaking

- `packTemplate` always writes the framework versions to a `framework` catalog under `catalogs:`. A template needs a `pnpm-workspace.copy.yaml` that has no `catalogs:` section of its own.

## 0.55.0 - 2026-12-22

### Changed

- A new app starts with about one story for each thing a person does in it, such as resetting a password, deleting an account or editing a note on two devices, instead of stories that prove Platform again. The packages prove their own behavior, so an app may delete the starter stories it kept about them.

### Breaking

- The starter loses `LabelledSwitch`, `CodePreview` and the `code-added` color, which none of its screens used. An app that uses one keeps it when it updates: `git checkout HEAD -- src/client/LabelledSwitch.tsx` brings the file back.
- `create-app update` deletes a removed starter story or kit that the app still has unchanged. One that the app changed stays with its contents as a Git modify/delete conflict: keep it with `git add -- <path>` or delete it with `git rm -- <path>`. A story that you wrote or kept and that imports a deleted kit no longer typechecks, and the update names it: `git checkout HEAD -- <path>` brings the kit back.

## 0.54.47 - 2026-12-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.46 - 2026-12-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.45 - 2026-12-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.44 - 2026-12-22

### Changed

- Generated apps typecheck with TypeScript 7.1.2. Their `minimumReleaseAgeExclude` also lists `typescript` and its platform packages, so an install accepts the pinned release while it is only days old.

## 0.54.43 - 2026-12-22

### Changed

- A failure of `create-app` with a cause prints the message of each cause in place of a stack trace.

## 0.54.42 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.41 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.40 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.39 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.38 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.37 - 2026-12-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.36 - 2026-12-21

### Changed

- Update `@shivaedev/sql` from 0.63.1 to 0.63.2.

## 0.54.35 - 2026-12-16

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.34 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.33 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.32 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.31 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.30 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.29 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.28 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.27 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.26 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.25 - 2026-12-15

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.24 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.23 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.22 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.21 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.20 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.19 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.18 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.17 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.16 - 2026-12-14

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.15 - 2026-12-14

### Fixed

- a generated app's stylesheet reads the classes of the built-in admin views, so their tables use their wide layout on wide screens.

## 0.54.14 - 2026-12-13

### Changed

- Update `@shivaedev/sql` from 0.63.0 to 0.63.1.

## 0.54.13 - 2026-12-12

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.12 - 2026-12-10

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.11 - 2026-12-10

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.10 - 2026-12-10

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.9 - 2026-12-10

### Changed

- the starter builds its admin area module in `src/client/admin/module.ts`, beside the admin shell, and `src/client/modules.ts` composes it.

## 0.54.8 - 2026-12-10

### Changed

- the starter builds its admin area in `src/client/adminArea.ts`, outside `admin/`, so the app's own navigation can import it under `imports/admin-paths`.

## 0.54.7 - 2026-12-10

### Changed

- the starter serves its admin pages with `serveAdminPage` and builds its admin area with `adminApp` over the generated client modules in `src/client/admin/area.ts`; the notes client module lists its statistics screen and `src/client/admin/foundationModule.tsx` lists the Jobs, Users and Sessions screens.
- a generated app's first commit and the starter docs describe the hook as Biome on the staged files; `pnpm ready` stays the full local gate.

## 0.54.6 - 2026-12-09

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.5 - 2026-12-09

### Changed

- The starter's Users, Jobs, Sessions and note statistics pages render under the shared admin layout, and its `AdminShell`, now `src/client/AdminShell.tsx`, reads the page title from the location.
- A generated app's `typecheck` script no longer runs `pnpm generate` first. `quality lint` already generates before it reads the sources, so `pnpm ready`, CI and the commit hook generated twice; installing still generates through `prepare`. Run `pnpm generate` or `pnpm lint` before a bare `pnpm typecheck` after changing an operation's `run`.
- The starter declares its spawned deployment script `src/test-support/deployApplication.ts` in `quality.config.ts` `entries`, and drops its unused `allowed` answer helper. It also declares the foundation kits that feature-module stories build on (`accountDeletion.ts`, `answers.ts`, `deploymentProcesses.ts` and `stylesheets.ts` in `src/test-support/`), because a `--minimal` app has no feature module to reach them.
- Generated apps pin `@vitejs/plugin-react` 6.3.1. An existing app adopts it by setting `@vitejs/plugin-react` to `6.3.1` in its `pnpm-workspace.yaml` catalog.

## 0.54.4 - 2026-12-09

### Changed

- Generated apps pin pnpm 12.26.0. An existing app adopts it by setting `packageManager` to `pnpm@12.26.0`.
- Generated apps' notes kits run an Effect inside React's `act` with test-story's `act(effect)` instead of `reactAct` around `Effect.runPromise`, so a kit has one pattern per job: `act(effect)` for an Effect and `reactAct` for a plain callback.

## 0.54.3 - 2026-12-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.2 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.54.1 - 2026-12-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.54.0 - 2026-12-08

### Breaking

- A generated app has one gate script, `ready`, which runs `quality ci`; the `ci` script is removed, and the generated GitHub Actions workflow runs `pnpm ready --coverage`. To migrate an app, set `"ready": "quality ci"` in `package.json`, delete the `ci` script, and change `pnpm run ci` to `pnpm ready` in `.github/workflows/ci.yml` and any other script or doc that calls it.

## 0.53.4 - 2026-12-08

### Changed

- Update `@shivaedev/sql` from 0.62.0 to 0.62.1.

## 0.53.3 - 2026-12-08

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

## 0.53.2 - 2026-12-07

### Changed

- generated apps pin the runtime pieces that platform now carries.
- runs git, npm, tar and pnpm through `@shivaedev/command`. A failed command now reports `create-app: git exited with code <n>: <stderr>` instead of `create-app: git <subcommand> failed: <stderr>`.

## 0.53.1 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.60.0 to 0.60.1.

## 0.53.0 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

### Breaking

- `create-app resource` writes host and screen kits that import `testDatabase` from `#test-support/postgres.ts` and pass it as `runIf`, so a skipped kit names the variable it needs. In an app created earlier, add `export const testDatabase = postgresTestUrl("TEST_DATABASE_URL");` to `src/test-support/postgres.ts`, read `testDatabase.url` where it read `url`, and replace `runIf: configured` with `runIf: testDatabase` in its kits.

## 0.52.23 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.59.0 to 0.59.1.

## 0.52.22 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.58.0 to 0.59.0.

## 0.52.21 - 2026-12-07

### Changed

- Generated apps pin pnpm 12.25.1, and their `pnpm lint` first runs `pnpm audit engines`, which fails when an installed package does not support the running Node.js or platform. An existing app adopts both by setting `packageManager` to `pnpm@12.25.1` and prefixing its `lint` script with `pnpm audit engines &&`.

## 0.52.20 - 2026-12-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.19 - 2026-12-07

### Changed

- Update `@shivaedev/sql` from 0.57.0 to 0.58.0.

## 0.52.18 - 2026-12-06

### Changed

- Update `@shivaedev/sql` from 0.56.0 to 0.57.0.

## 0.52.17 - 2026-11-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.16 - 2026-11-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.15 - 2026-11-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.14 - 2026-11-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.13 - 2026-11-22

### Changed

- Update `@shivaedev/sql` from 0.55.0 to 0.56.0.

## 0.52.12 - 2026-11-22

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.11 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.10 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.9 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.8 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.7 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.6 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.5 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.4 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.3 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.52.2 - 2026-11-21

### Changed

- generated apps check the session again by themselves after a failed check at launch; the session failure screen keeps its Retry button.

## 0.52.1 - 2026-11-21

### Changed

- Update `@shivaedev/sql` from 0.54.0 to 0.55.0.

## 0.52.0 - 2026-11-21

### Breaking

- generated apps mount their routes with react's `SessionApp`. `src/client/SessionApp.tsx`, `src/client/appRouter.tsx`, `src/client/rootRoute.ts` and `src/client/adapters/navigateTo.ts` are gone. The sign-in and password reset routes move into `src/client/accountModule.tsx`, a client module whose sign-in screen calls `useSessionRecheck()`; `src/client/routing.tsx` names the home page, shell, refused screen and search codec; `src/client/modules.ts` registers the app's auth and session types and `SessionRouter<typeof clientModules>` for typed links; `App.tsx` renders `<SessionApp {...routing} app={app} auth={auth.actions} history={history} persist={persist} recheck={auth.session.refresh} session={current} />`; `Home` reads `auth` from the root route's context; and `Shell.tsx` mounts `Notices` instead of `PermissionBoundary`. Story kits that called `appRouter` call `sessionRouter({ ...routing, auth, connection, history, registry, session })`, and a kit's `clientApp` list includes `accountModule` when it routes to sign-in. `create-app update` replaces the starter's files the app never edited and leaves conflict markers where it did.

## 0.51.0 - 2026-11-21

### Added

- `create-app resource <name>` also writes `client/module.tsx`, a client module that names the resource's generated contract and adds a signed-in `/<name>` route listing the account's items, with a screen story and its kit that open the route in the real app.

### Changed

- the starter's notes statistics and foundation admin registrations pass their modules to `registerAdmin`.

### Breaking

- generated apps list their client modules by folder. A module's client is one `client/module.tsx` that exports `clientModule(...)`; `src/client/modules.ts` is `export const clientModules = clientApp(modules)` over `#generated/client/modules.ts`, which includes the foundation's `src/client/admin/foundationModule.tsx`; `SessionApp` and `App` take that `app` in place of `connect`; `appRouter` is a plain function of `{ auth, connection, history, onAuthenticated, registry, session }`; and `src/client/Module.ts`, `src/client/AdminNavigation.ts`, `src/client/adapters/SessionConnectionBoundary.tsx`, `useAnonymousConnection.ts` and `useAppRouter.ts` are gone. To migrate a module, replace its `client/registration.tsx` with one `client/module.tsx` exporting `clientModule({ notes: Notes }, ({ notes }) => ({ routes: (root) => [...], warm }))`, and its admin registration with `client/admin/module.tsx` exporting `clientModule({ statistics: StatisticsPage.contract }, ({ statistics }) => ({ admin, routes: (root) => [...] }))`, so the admin fence keeps admin views out of member code: routes take `getParentRoute: () => root` and reach the clients by closure, and the registration's `api`, `bindings` and its Effect, registry and URL go. Then delete the module from the hand-written list in `src/client/modules.ts` and run `pnpm generate`. A client that one registration used to receive from another as a parameter becomes a contract named in each module's own record, such as `clientModule({ notes: Notes, tags: Tags }, ...)` in both modules; the app binds a contract that two modules name once, so both see the same live result. Declare the root route once, in `src/client/rootRoute.ts`, so every module's `routes(root)` gets it typed: `declare module "@shivaedev/react/client/module.ts" { interface Register { readonly root: ReturnType<typeof rootRoute> } }`. Import `AdminNavigation` from `@shivaedev/react/client/module.ts`, and move the `fullScreen` static-data declaration next to `Shell.tsx`. `create-app update` replaces the starter's files the app never edited and leaves conflict markers where it did.

## 0.50.2 - 2026-11-21

### Changed

- `add-resource` no longer writes `client/make.ts`; the resource's story kit makes its clients with `makeClient({ bookmarks: Bookmarks }, options)`.

## 0.50.1 - 2026-11-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.50.0 - 2026-11-21

### Changed

- generated apps state their auth once in `src/server/AppAuth.ts`. `src/server/authOptions.ts`, `src/server/admin/adapters/signUpEmail.ts` and `src/test-support/sessionPrecondition.ts` are gone; `src/server/admin/create.ts` is one `provisionAdmin` call, so `pnpm admin:create` run again for a registered email keeps that account; story kits mint users with test-kits' `mintUser(AppAuth, host, name, { role })`; and the story host passes `AUTH_TEST_SECRET` as `BETTER_AUTH_SECRET` instead of `applicationHost`'s removed `secret` option. Generated resource kits import `mintUser` from test-kits.

### Breaking

- generated apps register server modules by their folder. `src/server/modules.ts` imports `modules` from `#generated/server/modules.ts` and composes `appModules([serverRegistration(modules), ...modules], { replacements })`, and `create-app add-resource` no longer edits it. To migrate an app with a hand-written list, delete `const modules = [...] as const;` and the imports of the registrations it names from `src/server/modules.ts`, add `import { modules } from "#generated/server/modules.ts";`, keep the foundation's `serverRegistration(modules)` in the composition, make sure each module's registration is exported and written `satisfies AppModule`, and run `pnpm generate`. `create-app update` makes this change itself when the app never edited its list, and leaves conflict markers in `src/server/modules.ts` when it did. The starter's `dev` script now generates before it migrates, so a new module's migrations run on the first start.

## 0.49.0 - 2026-11-21

### Breaking

- import from `@shivaedev/create-app/frameworkCatalog.ts` instead of `@shivaedev/create-app/adapters/frameworkCatalog.ts`, which moved out of `adapters/`.

## 0.48.0 - 2026-11-20

### Added

- generated apps keep the remembered session and the stored query results in one `deviceStorage` Layer, passed to `authSession`'s `remember` and to `SessionBoundary`'s `persist`, and the notes list marks itself `aria-busy` while it updates.

## 0.47.1 - 2026-11-20

### Changed

- Generated apps use the latest released starter dependencies.

## 0.47.0 - 2026-11-20

### Added

- generated apps' client modules take an optional `warm` array of bound queries that `SessionApp` keeps subscribed for the session; the notes module lists its notes list.

### Changed

- generated apps start from the last verified session, so a returning person never sees "Checking your session…" and an offline launch shows the app instead of "Could not check your session."; their sign-out wipes the remembered session as soon as it succeeds.

## 0.46.6 - 2026-11-20

### Changed

- generated apps state their sign-in redirect once in the router context, read each route's query through `useQuery()` or `useLoaded()`, and their note route failure screen no longer handles signed-out visitors, whom the loader now redirects to sign-in.
- generated apps' note update and delete commands no longer map a stale version to `Conflict` themselves, and `src/modules/notes/server/changed.ts` is gone. A stale edit or delete now shows `This was changed or deleted since you loaded it. Refresh and try again.`

## 0.46.5 - 2026-11-20

### Changed

- generated apps mount one notice host in `src/client/Notices.tsx`, and their note screens carry no failure wiring: a conflict, a refused session and a defect each appear as a notice.
- the starter's notes screens call `useCreate(client.api.create, …)`, `useEditor(client.api.update, …)` and `useAction(client.api.delete, …)`, and its sessions page passes the bound revoke command.
- `create-app` writes a resource module without `requires` or the repository import it needed.

## 0.46.4 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.
- `create-app resource` writes the module's registration with `migrations: migrationsIn(import.meta.dirname)` and without a `name`.
- A generated resource declares its repository as `makeRepository(StoredItem, { collection: keys })`, taking its table name from the collection and its ID column and span names from the defaults.

## 0.46.3 - 2026-11-19

### Changed

- Update `@shivaedev/sql` from 0.49.0 to 0.50.0.

## 0.46.2 - 2026-11-18

### Changed

- Generated apps use the latest released starter dependencies.

## 0.46.1 - 2026-11-18

### Changed

- Update `@shivaedev/sql` from 0.48.0 to 0.49.0.

## 0.46.0 - 2026-11-18

### Added

- Generated apps' `index.html` marks the saved theme before the bundle runs: an inline script reads the `theme` storage key and sets the `dark` or `light` class on `<html>`, following the system when nothing valid is saved or storage is blocked, by the same rule `src/client/applyTheme.ts` applies once the app starts. A story fails when the script and the module disagree.
- Generated apps' `index.html` holds an outline of the page inside `#root`, styled with the app's Tailwind classes through an `@source` entry in `src/client/main.css`. The app's first render replaces it.
- Generated apps' route shell steps aside for a full-screen route. A route that sets `fullScreen: true` in TanStack Router's `staticData`, or sits under a parent route that does, renders without the shell's Main navigation and footer, including while that route is still loading on a cold open. The shell's loading line and the modules' overlays stay. `src/client/Module.ts` types the flag beside the module slots.

### Changed

- The generated `.gitignore` no longer lists `.platform/`.
- Generated apps' `src/client/main.tsx` starts the app through `startApp` in the new `src/client/startApp.tsx`.

## 0.45.0 - 2026-11-11

### Changed

- `create-app resource <name>` writes a defined module in the starter's notes shape: `<Module>.ts` with `defineModule` and the wire from `#generated/...`, a `model.ts`, and one file per operation under `server/` (`List.ts`, `Create.ts`) with `payload` and `*run`. Its registration names `module:`, its client imports the generated contract, and it no longer writes a service, a handler map, hand-written rejections or an `unavailable.ts` helper. Its output now lints cleanly as written.
- The first resource in a minimal app adds the `src/generated` entry under `imports/resolvable` in `quality.config.ts`; the command refuses before writing when the config's rules cannot take that entry.
- The app's `quality.config.ts` no longer names `src/generated`, and a minimal app's config is the full app's.
- `create-app resource` no longer adds a `generated` entry to a minimal app's `quality.config.ts`, and no longer refuses a config whose rules cannot take one.
- Generated applications write each notes operation once, as `payload` and `*run` in its own file under `src/modules/notes/server/`, listed in `src/modules/notes/Notes.ts` with `defineModule` and registered as `module: Notes`. `pnpm generate` writes the module's wire and browser contract into `src/generated`, and client code imports it from `#generated/modules/notes/Notes.ts`. A constraint violation that no operation maps now answers `InternalServerError` instead of `Conflict`.

## 0.44.1 - 2026-11-11

### Changed

- Generated apps take their Vite and Vitest configuration from `@shivaedev/build`, gain `generate` and `prepare` scripts so `pnpm install` writes `src/generated`, generate before `pnpm typecheck` and `pnpm dev`, and keep `src/generated` out of Git except its README. The packed template never contains generated files.
- `create-app resource` writes a list query without `reads`. Its repository read filters by the signed-in owner, so an open list listens on that owner's bucket, the same key the removed declaration named. The generated stories keep a list open and check that it receives its owner's new item and no update for another account's.
- Generated apps' notes queries leave out `reads`: `notes.get` listens on the note's row and `notes.list` on its owner's bucket, the keys their repository calls filter by. The note statistics query keeps `reads: () => [notes.list]`, because it counts the whole table through raw SQL.

### Fixed

- Generated apps ignore `.platform/`, where development runs keep their local trace store.

## 0.44.0 - 2026-11-10

### Breaking

- `appTemplate`, `prepareManifest`, `prepareFile` and `registryDependencies` in `@shivaedev/create-app/template.ts` now return Effects and fail with `CreateAppError` instead of throwing; `yield*` their results. `appFile` and `prepareFile` take and return `Uint8Array` instead of `Buffer`.

## 0.43.32 - 2026-11-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.31 - 2026-11-08

### Fixed

- generated applications return an Effect from their Railway config and yield `databaseService` before composing service definitions.

## 0.43.30 - 2026-11-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.29 - 2026-11-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.28 - 2026-11-08

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.27 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.26 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.25 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.24 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.2 to 0.46.3.

## 0.43.23 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.22 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.21 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.1 to 0.46.2.

## 0.43.20 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.19 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.18 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.17 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.16 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.15 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.46.0 to 0.46.1.

## 0.43.14 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.13 - 2026-11-07

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.12 - 2026-11-07

### Fixed

- Generated apps validate their test database through `local-postgres` before running tests, accepting localhost port 5432 and refusing remote hosts and redirecting connection parameters.

## 0.43.11 - 2026-11-07

### Changed

- Update `@shivaedev/sql` from 0.45.0 to 0.46.0.

## 0.43.10 - 2026-11-06

### Changed

- Generated apps own a lean PostgreSQL settings preset applied at startup and use Railway database defaults for scheduled backups, image auto-updates and page-cache trimming.

## 0.43.9 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.8 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.44.0 to 0.45.0.

## 0.43.7 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.6 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.5 - 2026-11-06

### Fixed

- Preserve the starter's declared Quality ownership facts when packing generated applications.

## 0.43.4 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.3 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.2 - 2026-11-06

### Changed

- Generated apps use the latest released starter dependencies.

## 0.43.1 - 2026-11-06

### Changed

- Update `@shivaedev/sql` from 0.43.0 to 0.44.0.

## 0.43.0 - 2026-11-05

### Changed

- The bundled starter follows the same request service model for notes, including private item reads and transactional job enqueue.

### Fixed

- Keep generated apps free of Quality debt by matching the notes service inventory to its traced operation exports and placing the authentication runtime bridge in `adapters/`.

### Breaking

- Resource generation emits `server/service.ts` and `server/Repository.ts` with separate traced operations that yield the repository and session caller. Migrate custom resource tooling from `server/Service.ts`, `server/makeRepository.ts` and PascalCase service exports to `server/service.ts`, `server/Repository.ts` and lower-camel exports such as `bookmarksService`. Then declare repositories with `defineRepository`, register caller-dependent service Layers in `requestServices`, and remove acting-user arguments from operations and handlers. Single writes commit without `transact`; keep transactions for writes that must commit together, including job enqueue.

## 0.42.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. Generated apps pin the Effect stack to 4.1.0, and `createApp` requires `SecureRandom` from `effect/crypto` instead of `Crypto`.

## 0.41.3 - 2026-11-05

### Changed

- Generated apps omit the sample notes browser scenario and its dedicated command. Use `pnpm browser-check --page / --text "Sign in"` for local screenshots and visible-text checks; live updates remain covered by the changes, contract and react stories.

### Fixed

- Generate full and minimal starter apps with an empty Quality baseline; keep the Better Auth client bridge in adapters and use native Effect paths for migration loading.
- Starter and generated application stories use controlled clocks.

## 0.41.2 - 2026-11-05

### Fixed

- Generated starter PostgreSQL story kits skip locally when `TEST_DATABASE_URL` is absent or empty and fail collection in CI when it is missing.
- Generated applications import runtime story helpers from test-kits.

## 0.41.1 - 2026-11-04

### Changed

- Generated apps use the latest released starter dependencies.

## 0.41.0 - 2026-11-04

### Fixed

- Generated minimal-app guidance describes optional notes-module paths as examples instead of pointing at files excluded from the app.

### Breaking

- Generated apps store published framework pins in the `framework` catalog of pnpm-workspace.yaml and reference them as catalog:framework in package.json. After a template update, review those catalog pins and run pnpm install. Tools reading framework versions from literal manifest values must resolve the framework catalog instead.

## 0.40.1 - 2026-11-04

### Changed

- Generated apps pin the Effect stack to 4.0.7. Install the 4.0.7 Effect stack together.

## 0.40.0 - 2026-11-04

### Added

- Generated apps include `pnpm db:seed` with a declaration for local owner and user demo personas.

### Fixed

- Generated starter deployment stories wait for blocked PostgreSQL sessions through test-sql's catalog observations.
- The starter retains its signed-in screen when session checks cannot reach the server and unmounts signed-in routes during sign-out.

## 0.39.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.38.5 - 2026-11-04

### Changed

- Generated apps use the latest released starter dependencies.

## 0.38.4 - 2026-11-04

### Fixed

- Generated resource stories use a controlled clock seeded at the current date so minted sessions remain valid for Better Auth. Generator and starter-update stories also use the controlled clock and observe child-process completion.

## 0.38.3 - 2026-11-03

### Fixed

- Generated starter worker stories pass lease time through the host verb instead of fixed sleeps.

## 0.38.2 - 2026-11-03

### Changed

- Generated apps use the latest released starter dependencies.

## 0.38.1 - 2026-11-03

### Changed

- Generated starters take test-kits as a development dependency and use its email and signed-in session helpers.

### Fixed

- generated notes handlers apply one group boundary while preserving each operation's declared rejections.
- Generated starter apps check note read access without an RPC boundary inside the callback. Unreadable stored notes report unavailable access, and missing notes and database outages retain their native failures.

## 0.38.0 - 2026-11-03

### Added

- Generated apps let client modules declare optional menu entries, overlays and footer content beside their routes. The shared shell renders each slot in module registration order; modules without slots keep their existing output.
- Add `create-app resource <name>` to scaffold an authenticated resource's contract, service, repository, numbered PostgreSQL migration, client and story kit in a generated app, with one server module registration. Existing destination files are named and preserved; admin pages and jobs remain optional.

### Changed

- Generated applications provide identity's user directory for admin user lists, pagination and role changes.
- Generated apps use identity's Better Auth client adapters and pass their Effects to React's atom helpers.
- Generated apps compose server admin handlers and the Jobs inventory from the server feature list; browser registrations retain only page declarations, queue schemas and client bindings.
- Generated Railway configurations compose the deploy package for web migrations, proxy settings and worker draining. The generated README lists all required shared variables, including production email settings.
- Generated apps run lint, typecheck and tests through the shared heavy lock, and rerun failed tests in a fresh process by default. Test reports stay out of Git and generated templates.
- Generated apps assert job results through application responses and clone a database template prepared by the production initializer. Deployment and backfill stories select an empty database with a trait.

### Fixed

- Generated apps receive the current story-testing guidance and exercise email delivery failures through the real mailer and a refusing Resend HTTP endpoint.
- Generate starter apps with the new admin view imports and Tailwind source paths.
- Generated apps compose module bindings through contract and pass the rendering registry into every client registration, including the signed-out router.
- Supply the Crypto layer in generated applications' standalone migration entry point.
- Generated apps adapt the default module factory to the session connection callback. The callback's registry argument no longer replaces the factory's optional registrations list, so signed-in and anonymous screens render without the `Not a valid effect: ~effect/reactivity/AtomRegistry` failure. Existing apps can apply the template update or change the default connection in `SessionApp` to `(session) => clientModules(session)`.
- The local notes scenario allows the host’s normal 30-second session revalidation period and checks the current sign-in screen after sign-out.
- Generated minimal apps remove the notes module from the shared host and worker list without retaining a separate worker registry. Updating an older minimal app removes its unmodified worker registry when workers move into application modules.
- Generated notes test hosts supply the authenticated viewer alongside identity and session data so native contract reads use the fixture's session.
- Generate the foundation migration loader with Effect's Path service so new apps pass adapter import checks and their initial Quality hook.
- Generated starters pass the redacted auth email URL directly to their email queue, preserving redaction until the mailer renders it.
- Generated apps rely on identity's scoped auth mount for startup readiness, including admin creation and session fixtures, without an application-owned readiness adapter.
- Generate apps with the jobs factory imported from its adapter path so they compile with the scoped jobs engine.
- Generated apps include the rate-limit store migration so authentication emails use the shared PostgreSQL window.
- Generated apps serve public assets and authorized admin documents with the server's shared cache and security headers.
- Generated starter Users screen stories exercise the app's real PostgreSQL role management and permission enforcement instead of a replacement backend.
- Generate application stories with the test-story adapter imports so new applications pass their initial quality gate.
- Resolve application aliases through package imports so generated apps do not redirect a dependency’s private imports into application files.

### Breaking

- Generated app client registrations and custom connection callbacks return construction Effects. Wrap existing synchronous registration values in `Effect.succeed`, or read `AtomRegistry.AtomRegistry` in the Effect for session-scoped bindings. Return `clientModules(session, registrationEffects)` from custom connections; `SessionApp` provides the rendering registry.
- Generates the notes browser scenario in full apps under `tooling/notes/browser-check` (minimal apps omit it) and exposes it as `browser-check:live-notes`. After applying a template update, replace `pnpm browser-check --live-notes` with `pnpm browser-check:live-notes`; `--url` and the existing credential variables still apply.
- Generated apps import role declarations from identity. Update customized starter role declarations to import `AssignRoles` from `@shivaedev/identity/roles.ts` instead of `@shivaedev/access/roles.ts`.

## 0.37.0 - 2026-11-02

### Added

- Generated apps select and sync the story-testing skill from `@shivaedev/skills`, link their agent guide to the local copy and check managed skills during lint.

### Fixed

- Refresh the application's lockfile during `create-app update` even when CI freezes installs by default.
- Include authentication email and session sweep queues in Jobs administration in full and minimal generated apps, using shared foundation queue declarations for producers, workers and administration.
- Preserve `shivaedevSkills` when preparing full and minimal app manifests.
- Leave starter deletions of customized app files as Git modify/delete conflicts, preserving app contents and applying the rest of the starter delta. Record the applied generator version and explain how to keep or delete each conflicted file.
- Generated apps apply the host's replacement Layer to module ports before binding services, including the notes source, rate-limit store and job queue.
- Note creation, import and edits commit with their word-count enqueue. An enqueue failure rejects the request and rolls back the note write.

## 0.36.0 - 2026-11-02

### Added

- Add `redactBrowserText` to mask quoted browser literals, including escaped quotes and multiline content, while preserving diagnostic shape and the existing server text policy.
- Add opt-in `browserErrors` settings for an Error log per report, signed-in `user.id` attribution and session enforcement. The starter enables all three.

### Fixed

- Mask browser report messages and stacks before they reach diagnostic sinks and record reports at Error severity.
- Apply starter updates to apps inside enclosing Git repositories while preserving sibling files and unrelated staged changes. Keep the generation record unchanged when a nonempty starter delta applies no changes.
- Generated notes apps show an alert when adding or saving a note defects, keep the draft, and handle delete completion in the note's own action.
- Generated Railway workers receive shared `RESEND_API_KEY`, `EMAIL_FROM` and `PUBLIC_URL` settings. Production workers require an explicit email sender at startup; deployment instructions describe queued auth email delivery and the worker's production settings.
- Generated starter stories settle through screen pending signals and completed HTTP/live results instead of status markup or timed connection sampling. Remove the redundant third-party session lifecycle fixture and its teardown delays.

## 0.35.0 - 2026-11-01

### Added

- Enforce `imports/admin-paths`: report admin-only source files outside an `admin/` path and admin files reached by member code, naming the destination folder. Follow production imports within each source tree while allowing registration composition and shared member dependencies.
- Admit per-key budgets through `@shivaedev/rate-limit`, with an Effect-clock memory store, a PostgreSQL adapter, and typed `TooManyRequests` carrying a retry time.
- Include rate limiting in Platform and demonstrate a per-user note creation budget in generated applications.
- Send transactional email through a Resend-backed Mailer or development log, with typed message queues, job-id idempotency, backoff and provider-timed rate-limit retries.
- Read delivered messages and one-time links through a fake Resend inbox in stories.
- Include the email package in Platform for applications, including the starter's queued authentication emails.

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

### Breaking

- Generated apps keep shared declarations outside the admin-only tree. Migrate custom `ReadStatistics` imports from `#admin/ReadStatistics.ts` to `#ReadStatistics.ts`, and custom `AdminNavigation` type imports from `#client/admin/Shell.tsx` to `#client/AdminNavigation.ts`.

## 0.34.0 - 2026-11-01

### Added

- Wire Better Auth's four email callbacks through one `emails` mount option. Deliver typed account confirmation, email-change approval, new-address confirmation, password-reset and existing-account messages with application route links and decoded new addresses.
- Throttle email delivery attempts per account and message kind within a configurable, mount-local window that defaults to one minute.
- Generated starters wire typed, throttled auth emails and provide application confirmation and password-reset routes.

## 0.33.0 - 2026-11-01

### Added

- Export Effect logs as trace events and ErrorReporter reports as error spans through the redacting Railway OTLP pipeline in appHost and worker Layers.
- Mount a same-origin browser error reporting route in appHost, with server redaction, bounded reports and per-client rate limiting.
- Generated starters enable Railway manual tracing for web and worker services and mount browser reporting by default.
- Add useBrowserErrors to forward uncaught browser errors and unhandled rejections to the host, removing listeners on unmount.
- Rules can validate inventory-dependent configuration through `defineRule`'s `validate` callback before checking files.
- Identity exposes `signInAgain(auth, userId)` to mint a fresh test session for an existing user using the caller's Effect Clock and Better Auth's configured lifetime.
- Generated apps provide session renewal verbs for HTTP visitors and browser cookies after long story clock jumps.

### Changed

- Generated starters declare auth ownership with reasoned globs for Quality.
- The starter's app and cookie story kits start TestClock at the present by default so Better Auth's wall-clock endpoints accept minted sessions. Stories can still choose an explicit clock.

### Fixed

- Mask complete RPC payload annotations before exporting logs and error reports, keeping sensitive error values out of Railway diagnostics even when the request uses public field names.
- Enable Biome's `noDelete` as an error while disabling its automatic fix so diagnostics remain visible without rewriting deletion behavior.

### Breaking

- Glob options (`toolOwned`, `content`, `edge`, `owners` and `suites`) require `{ glob, reason }` declarations. Replace each string with a declaration explaining its purpose, and remove patterns that match no current inventoried file. Stale declarations fail configuration.
- Lint and baseline commands refuse legacy exception registries. Run `quality exceptions migrate` (or `quality exceptions migrate --from <registry>`) to move entries into config exceptions.

## 0.32.1 - 2026-10-31

### Changed

- Generate admin-only declarations, reads, registrations, views and story support under `admin/` paths, keeping note statistics inside the notes module. The bootstrap command remains `pnpm admin:create`.

## 0.32.0 - 2026-10-31

### Added

- Admin pages can declare a detail path under `route.detail`. `adminDocuments` and `adminPermissionGuard` use the registered page's permission for its list and detail paths.
- Identity permission layers accept native context keys for permission middleware.
- Generate frozen PostgreSQL auth migration modules containing checked-in SQL with no Better Auth runtime dependency. Check migrated databases against current auth options and report missing tables, fields, indexes, types and nullability changes.
- Generated applications ship frozen auth migrations, retain their Quality configuration, and include a PostgreSQL story that checks their current auth options for drift.
- Identity mounts accept a configured `accountRoleSeed` to grant a role to named provider accounts at boot and sign-in through the guarded `assignRole` path. The shared `ProviderAccounts` schema accepts empty lists for seeds while `AllowedAccounts` continues to require at least one account.

### Changed

- Generated applications declare their owner seed from `AUTH_OWNER_ACCOUNTS`, with empty and unset lists granting nothing.

### Fixed

- Generated apps use admin registration for permission layers and guard each admin document by its registered page.
- Execute live auth migration DDL through the native SQL transaction connection, so a preceding migration referencing users cannot block a later auth alteration through another pool.
- Trusted `assignRole` commands work without an application Reactivity Layer and preserve an existing service for commit invalidation.
- Generated apps mount with the system theme when browser storage is blocked. Theme choices still apply when storage cannot save them.

### Breaking

- Admin registrations install their pages' permission middleware and require `AdminSessions` when their handler layer builds. Provide `Layer.succeed(AdminSessions, sessions)` once at the host instead of installing each page's `permissionLayer` by hand. Missing policy fails startup with the page id and permission name.
- Declare page middleware with identity’s `permissionMiddleware` so it provides `Identity` and `SessionUser` with the shared identity failures.
- Generated apps import `ReadStatistics` from `#ReadStatistics.ts` and `StatisticsPermission` from `#modules/notes/StatisticsPermission.ts`; migrate custom imports of `#appPermissions.ts` when applying the template update.

## 0.31.0 - 2026-10-31

### Added

- `migrateBetterAuth` runs Better Auth schema migrations using the database from Effect's SQL service. Applications pass auth configuration without a database pool.
- Generated applications mount roles through identity, migrate the stored default through a numbered migration, and bootstrap the first owner through `assignRole`.
- Declare the user role field and its sign-up default through identity, and adopt existing users with `migrateBetterAuth(options, { defaultRole })` without an application backfill. Fresh and upgraded PostgreSQL schemas have the same non-null text column and database default.
- Let identity's database story kit migrate schemas with or without roles, inspect the stored role column and user roles, and model a missing role.

### Fixed

- Generated applications start with no quality baseline and rely on the jobs package’s peer installation of `pg-boss`.
- Loaded editors construct their form from the supplied row without an unreachable synchronous guard.
- Refuse missing stored roles with `Forbidden` and log the migration fix instead of failing requests with a defect.

### Breaking

- `registerAdmin` reports missing or extra page handlers as defects when its handler Layer is built. Consumers that catch synchronous registration errors must instead observe Layer acquisition failures.
- Pass `defaultRole` alongside `roles` to `betterAuthMount`. Remove application-owned role `additionalFields` and Better Auth's `admin()` plugin if it was only supplying roles. Add and run a numbered `migrateBetterAuth(options, { defaultRole })` migration before deploying, then bootstrap administrators through `assignRole`.

## 0.30.0 - 2026-10-31

### Added

- `quality baseline write --first-adoption --rule <id>` records existing debt when a shared rule that refuses config exceptions gains new checks. It may include unchanged files; ordinary baseline writes still require changed `--file` selections. Review the resulting counts and state why retained debt needs a separate migration.

### Fixed

- Minimal generated apps carry the same existing foundation-registration boundary debt as the full template, so their first commit passes the stricter Quality gate after baseline pruning.
- Record the applied starter version even when its merge leaves conflicts. List conflict-marker files and unresolved Git conflicts, run install and the app's typecheck, and exit nonzero with the remaining work instead of claiming success. Include dependency re-resolution guidance when pnpm rejects a trust downgrade.

### Breaking

- `effect/boundary` reports synchronous Node filesystem and child-process calls, core `Effect.run*` runners, Promise parameters and callbacks, throwing APIs inside `Effect.sync`, and each call to a helper that throws. Move IO to Effect services, yield computations in the current runtime, and use `Effect.try` with tagged failures for throwing work. Outside-library bridges belong in `adapters/`. Record retained first-adoption debt with `quality baseline write --rule effect/boundary --first-adoption`, then lower it with `quality baseline tighten` as repairs land. Runners remain accepted at entry points, in tool configs and in tests.
- Consumers calling `runtimeOf` or `runtimeDeclarationProblems` from `@shivaedev/quality/imports/runtime.ts` must provide Effect's `FileSystem.FileSystem` service, for example with `NodeFileSystem.layer`. Directory probes now use that service and report filesystem failures as `FilesystemFailure`; only missing directories are treated as absent.
- Consumers constructing `Command` records from `@shivaedev/quality/cli/args.ts` with `_tag: "BaselineWrite"` must set `firstAdoption: false` for ordinary scoped writes, or `true` for an explicit shared-policy upgrade.

## 0.29.0 - 2026-10-31

### Added

- `JobsView` from `@shivaedev/admin/client/JobsView.ts` renders failed and dead-lettered jobs, readable failure summaries, health, counts, pagination and detail using the application's bound Jobs client and shared queue names. An optional native retry action enables retry for failed originals; the Jobs page's grants remain enforced by its host.
- Provide `SessionsPage` and `SessionsView` using identity's session administration calls and permission, with session timestamps, an own-session marker and inline revoke confirmation. Applications supply the current session id and sign-out callback.
- Generated starters mount the Sessions admin page and sign out after revoking the current session.
- `SessionBoundary` accepts `redirectTo` and an optional `navigate` callback to continue sign-in through a same-origin URL replacement after unmounting the signed-out tree and before mounting the signed-in tree. Unsafe targets fall back to `/`.
- React's `permissionGuard` accepts `staticData.signedIn: true` for routes that require a session without a permission grant. Signed-out viewers use the existing sign-in redirect and return location; undeclared routes remain public and matched permission requirements still apply.

### Changed

- Generated starters use the shared admin Jobs view and include its styles from both standalone and workspace installs.
- Server and the platform dependency shell no longer declare `pg` as an optional peer; its PostgreSQL integration uses the native pool from sql.
- Generated starters import schedule definitions and the default queue client factory from their defining modules.
- Generated apps declare the notes routes as signed-in-only and install `permissionGuard` once at the root, redirecting signed-out viewers before loading notes.

### Fixed

- Report ambient runtime workarounds in core code: runners over Clock, Config and Random, unsafe clock reads, cryptographic randomness, performance time, process state and scheduling. Entry points, tool configs, adapters and test-support retain their boundary role for these checks.
- Generated apps prune their copied baseline after formatting and before the initial commit, so repaired debt cannot block the strict commit gate.
- Generated app guidance shows file-scoped baseline writes and stages new files before recording their debt.
- Failing reports point moved files to baseline pruning instead of suggesting repo-wide debt recording.
- Report exported type aliases of imports, value aliases with `typeof` annotations or local const chains, object facades and unchanged forwarding functions, with repairs naming their defining modules. Keep wrappers that transform inputs, add steps, supply defaults or declare overloads.
- Generated apps let the boundary hand off sign-in navigation and identify cookie sessions by user id, preserving signed-in screen state when a session rotates after a password change.
- Generated applications finish Better Auth's startup schema validation before using authentication or releasing its database scope.

### Breaking

- Repositories upgrading Quality must repair the newly reported ambient access or record existing adoption debt with `quality baseline write --rule biome/plugin`, then lower it as repairs land.
- `createApp` reads secret bytes from Effect's Crypto service. Applications embedding this Effect must provide `Crypto.Crypto`, for example with `NodeServices.layer` or `NodeCrypto.layer` from `@effect/platform-node`. The create-app command already provides it.
- The pg-boss testing-expiration bridge moved from `@shivaedev/jobs/server/internal/testingExpirations.ts` to `@shivaedev/jobs/server/adapters/testingExpirations.ts`. Consumers importing that internal path must import the adapter path instead.
- Replace `authDatabase(url, { max, application_name })` from identity's `server/better-auth/mount.ts` with `yield* betterAuthDatabase()` from `server/better-auth/adapters/database.ts`, inside the application's SQL environment. Pass the result as Better Auth's `database`. Use sql's `postgresLayer` for standalone processes; database-backed `appHost` exposes the client inside its `application` Effect. Move connection settings to `maxConnections` and `applicationName` on that SQL Layer. Auth now shares its connection budget and lifecycle; remove direct `pg` dependencies when no longer used.
- Replace `authTestDatabase(pool)` with `yield* authTestDatabase` in identity test fixtures, provided with the application's `SqlClient`.
- When applying the generated starter update, replace `poolSizes.auth` with the shared `poolSizes.sql` budget. Auth migrations use the application SQL environment; remove custom `AuthMigrationDatabase` providers.
- Recording an existing baseline now requires `--rule <id> --file <path>`, and every selected file must be changed since `HEAD`. Replace repo-wide rule writes with explicit changed paths, repeating `--file` as needed; stage new files first. Direct callers pass selected paths as `writeBaseline`'s fourth argument. Initial adoption without a baseline still records existing debt once. For renames, use `quality baseline prune --against <base>` to carry existing counts.
- Pre-commit rejects staged baseline counts that allow more findings than remain in their files. Run `quality baseline tighten --staged` and stage the resulting baseline changes before committing a repair.
- Quality: the gate now rejects imported second names even when they use type aliases, value annotations, object facades or forwarding functions. Import from the defining module and remove the second name; existing facade debt can be recorded at adoption. Import `USAGE` from `cli/messages.ts` instead of `cli/args.ts`.
- Jobs: import `defaultClientFactory` from `@shivaedev/jobs/server/defaultClientFactory.ts` instead of `server/client.ts`. Import `defineSchedule` from `@shivaedev/jobs/server/defineSchedule.ts` instead of `server/definition.ts`. The removed `server/internal/nativeClient.ts` and `server/internal/scheduleDefinition.ts` exports migrate to those same modules as `defaultClientFactory` and `defineSchedule`. The default factory now exposes its native pg-boss return type; type custom factory mocks against `PgBossClient` or `PgBossClientFactory` from `server/client.ts`.
- React: import `resumeSignal`, `ResumeOptions`, `ResumeSource` and `ResumeWindow` from `@shivaedev/contract/resume.ts`; `@shivaedev/react/resumeSignal.ts` is removed.
- Work Board: import `Identity` from `path/Identity.ts`, view state helpers from `browser/views/state.ts`, `isMarkdown` from `path/isMarkdown.ts`, and `processes` from `server/processOwnership.ts`. The forwarding `server/views/state.ts` and `server/integration/processes.ts` modules are removed. Replace the removed `attention` facade with imports of `managedRequestReceipt` from `server/attention/managedRequestReceipt.ts`, `attentionProjection` from `server/attention/projection.ts`, and `RequestReceipt` from `attention/RequestReceipt.ts`. Replace the removed `publication` facade with direct imports from `server/responses/publicationDirectory.ts`. Import `Changes` from `server/files/changes.ts`, `MarkdownFile` from `server/files/list.ts`, `Snapshot` from `server/search/snapshot.ts`, metadata document/model/diagnostic/parsed types from `integration/metadata.ts`, `InboxProjection` from `browser/views/schema.ts` instead of `AttentionProjection`, `SourceFailure` from `diagnostics/source.ts`, and `WorkspaceOptions` from `server/workspace.ts` instead of the integration facades. Metadata types are also removed from `server/metadata/model.ts` and `server/metadata/parse.ts`; import them from `integration/metadata.ts`.
- Work Fleet: import `WAIT_EXIT`, `WaitState`, `WaitOutcome` and `settled` from `host/waitOutcome.ts` instead of `host/wait.ts`; import `fleetRecords` from `fleetRecords.ts` instead of `operations.ts`.

## 0.28.0 - 2026-10-31

### Added

- `@shivaedev/react`: `queryRoute` passes the loader's router context to its query factory alongside params and validated search. Annotate `context` with the parent route's `types.allContext` to read declared clients and viewer state with type checking.

### Changed

- `@shivaedev/create-app`: generated starter routes read clients and session state from native router context instead of taking them as route factory parameters.

### Fixed

- Generated applications provide Node services when running database setup, so setup commands participate in Effect interruption and typed failure handling.

### Breaking

- `@shivaedev/local-postgres`: `assertLocalDatabase`, `sql`, `startPostgres`, `prepareDatabases` and lower-level command helpers return Effects. Yield them in an Effect program and provide `ChildProcessSpawner` for commands, for example with `NodeServices.layer` at a Node entry point. Replace synchronous try/catch with Effect error handling. Command failures use `PostgresCommandError`; local-target and image refusals use `LocalPostgresError`. Construct the Schema tagged errors as `new PostgresVersionMismatch({ expectedVersion: "18.6", observedVersion })` or `new PostgresSettingError({ container: "development-postgres", setting: "max_connections", cause })`. Exhausted readiness checks retain their final failure instead of reporting an unobserved version mismatch.
- `@shivaedev/server`: `setupDatabases()` requires `ChildProcessSpawner` and exposes local PostgreSQL failures in its typed error channel. Provide `NodeServices.layer` at the setup entry point instead of relying on synchronous commands hidden inside the host.

## 0.27.0 - 2026-10-31

### Added

- `makePgBoss(identifier, queueNames)` accepts names from a browser-safe module shared with queue definitions and client filters. Each jobs Layer checks that its queue and schedule registrations match the declaration, and fails boot with `PgBossQueueNamesError` listing missing and unexpected names.
- List active sessions with user details and activity times, and revoke one session through the permission-guarded `identity.sessions` contract. Session revocation uses the existing request and live subscription revalidation path.
- Generated applications grant session management to their admin and owner roles.

### Changed

- Generated applications validate server queue registrations against the shared browser-safe declarations used by the admin Jobs page.

### Breaking

- Jobs Layers include `PgBossQueueNamesError` in their typed startup errors. Consumers with explicit error unions must add this error or handle its tag. Existing services that omit the optional name declaration keep their registration behavior.

## 0.26.4 - 2026-10-30

### Changed

- Generated apps use the latest released starter dependencies.

## 0.26.3 - 2026-10-30

### Changed

- Generated starter apps assign the first owner through identity’s role verb and let identity close Better Auth’s role endpoints.

## 0.26.2 - 2026-10-30

### Changed

- Generated apps use the latest released starter dependencies.

## 0.26.1 - 2026-10-30

### Changed

- Generated apps use the latest released starter dependencies.

## 0.26.0 - 2026-10-30

### Fixed

- Live reads and change subscriptions preserve policy failures instead of reporting read denial. Generated starter apps report notes database connection failures as `ServiceUnavailable` during the owner's live read.

### Breaking

- Query read policies declare their error and service channels with `QueryReadPolicy<Payload, E, R>`. Declare policy errors in the query's `rejections` and provide policy services when building its handler Layer. Custom subscription adapters call `querySubscription(rpc, references, viewer)` instead of resolving requests themselves. Use the native RPC type when calling `authorizeReads` or `resolveChanges` so their inferred channels include policy requirements and errors. The generated change stream includes the queries' declared rejections and service requirements; consumers handling that stream must handle those errors too.
- Admin pages install their permission's read policy for every query, preserving additional query restrictions. Remove repeated page-grant policies from individual queries and supply the page's permission middleware with the handler Layers.

## 0.25.2 - 2026-10-30

### Changed

- Generated apps use the latest released starter dependencies.

## 0.25.1 - 2026-10-30

### Changed

- Release with updated workspace dependencies.

## 0.25.0 - 2026-10-30

### Added

- Export generator modules through `@shivaedev/create-app/*.ts` so tooling can reuse scaffolding, template packing and starter updates. Importing `pack.ts` leaves template generation to its direct command invocation.
- Expose the native submission `cause` on `useEditor`, `useCreate` and `SaveState` so applications can render failures that include defects.
- Identity's `trustedOrigins` accepts an optional `sameOrigin: { trustedProxy }` policy using the transport guard's loopback and trusted-proxy authority checks. Session resolution supplies the transport peer address; RPC message headers cannot establish proxy trust.

### Changed

- Generated applications import React test helpers from their existing `@shivaedev/test-story` development dependency.
- Generated notes apps derive live list and detail invalidations from repository writes, including word-count jobs, with the owner bucket declared on the stored model.
- Generated applications keep jobs connection strings redacted and provide one app pg-boss Layer to feature registrations, producers and workers, replacing per-feature connection arguments and Symbol cache keys.

### Fixed

- A failed initial commit names the Git command as `git commit -m 'Initialize a generated app'`, without the fallback identity flags.
- Ignore repeated sign-out dispatch while sign-out is pending.
- Generated apps send an explicitly signed-out visitor to sign-in when the replacement session receives `Unauthorized` from the notes route.
- Generated apps retain database failure causes, report constraint violations as conflicts, validate trimmed titles in their Schema, and show the session error screen for malformed session payloads.
- Keep template preparation and rendering failures as non-enumerable causes, name the failed step and file, and include the cause in CLI error logs.
- Generated apps accept their own forwarded HTTPS RPC requests without `PUBLIC_URL`, while refusing foreign origins. A configured `PUBLIC_URL` remains the explicit RPC origin allowlist.

### Breaking

- `useSignOut` stops follow-up navigation on component unmount or registry disposal. Keep the component mounted until the request completes, or let the replacement session's route policy navigate to sign-in when a session refresh unmounts it first.
- Move the React test helpers to `@shivaedev/test-story/client/react.ts`. Replace imports from `@shivaedev/react/client/testing.ts` with this path for `render`, `eventually`, `captureReactWarnings`, `expectNoReactWarnings` and their types. Add `@shivaedev/test-story` as a development dependency and install its React helpers' optional peers `react`, `react-dom` and `@effect/atom-react` when using them. React no longer brings `@shivaedev/test` into applications as a runtime dependency.
- Generated notes apps remove the test-only `notes.whoami` RPC. Read the viewer through identity's session API instead.
- Notes RPC callers decode raw titles with `NoteFields` or `NoteEditFields` before submitting; title validation now happens in the Schema. Handle database constraint rejections as `Conflict` and unexpected failures as `InternalServerError`.
- `appFile` validates `package.json` with the starter's concrete manifest schema. Use manifests from `packTemplate`, or supply the complete starter manifest shape with string-valued dependency, script, import and engine maps instead of arbitrary JSON objects.

## 0.24.0 - 2026-10-30

### Added

- Inspect running apps locally with browser-check screenshots, test-user sign-in and smoke checks, installing Chromium only when the command runs.
- Give generated apps an opt-in browser-check script and ignored screenshot folder, outside app CI and ready checks.
- Generated apps report coverage and JUnit from one stable `CI` job, uploading a `coverage-tests` artifact with commit and job metadata. CI skips draft pull requests, cancels superseded pull-request runs and preserves default-branch measurements. Existing apps receive the workflow through `create-app update`.
- Quality accepts app migrations referencing the auth user id with `ON DELETE CASCADE` or `ON DELETE SET NULL`, while keeping auth reads and writes behind identity.
- Identity exports `userReference` from `server/better-auth/userReference.ts` so app migrations share the user table and id column names.
- Starter notes use a `user_id` foreign key with cascading deletion. A numbered migration renames the existing ownership column and adds the constraint for existing apps.

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.
- `@shivaedev/create-app` omits unused chart and tooltip components and Recharts from generated apps, and removes the notes table dependency from minimal apps and their starter updates. Generated guidance explains Quality's test naming, the dev server forwards `/health`, and Railway workers use the default restart policy. Existing apps receive the removals through `create-app update`.
- The starter's Railway deployment supplies `TRUSTED_PROXY=100.64.0.0/10` and `AUTH_CLIENT_IP_HEADER=x-real-ip` through its shared proxy configuration. Generated deployment docs explain the automatic Railway settings and when a host refuses to boot.
- New apps include an outbound HTTP adapter example in the notes module, with stories covering success, error statuses and malformed bodies against a fake API.
- The `story-testing` skill covers how a story reads: one name per actor, actions that name their change, a proven before state, domain outcomes, a separated action, a true title, `outcomes` for several checks, explained setup, one behaviour per story, stories only for plausible regressions, and settling on events. It now applies to package stories as well as app stories.
- Generated apps record the starter's existing findings for the new story rules in their baseline.
- Quality applies Biome’s test-title check only to `*.test.*`, `*.spec.*` and `test-support/` files, so ordinary helpers named `describe`, `it` or `test` do not receive test-title findings.
- Quality and starter guidance explain that a `CreateSpace` component in `spaces/client/` is named `Create.tsx`, keeping the full export name without repeating a folder in the file name.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

### Breaking

- `@shivaedev/admin`: Move page declarations and `registerAdmin` handler maps into their owning modules. Combine their registries with `mergeAdminRegistries` in browser composition and their registrations with `mergeAdminRegistrations` in the application host. Registration now exposes its pages; duplicate page ids are rejected by TypeScript as well as at runtime. Keep each module's handler Layer with its page registration.
- `@shivaedev/create-app`: The starter foundation owns Users and Jobs, and notes registers only its statistics page. Move application pages and handlers into their owning module registrations and combine them at the host; client modules contribute navigation through their own registry. Run `create-app update` to merge the starter side, preserving application customizations through its normal merge flow. Minimal apps retain Users and Jobs when notes is removed.
- `@shivaedev/server` refuses to start a session host bound to a non-loopback address without proxy trust, with a typed `TrustedProxyRequired` error naming the missing setting. Set `TRUSTED_PROXY` to your proxy's peer IP addresses or CIDR ranges, set `config.trustedProxy`, or deploy with the starter's Railway configuration. Local loopback hosts keep working without it.
- Specs get new findings from three story rules. `tests/domain-outcomes` reports Effect `Exit`, `Cause` and `Result` uses, `_tag` reads and `"Success"` or `"Failure"` tagged literals: return the outcome in the domain's words from a kit verb or readout. `tests/grouped-outcomes` reports consecutive `expect(yield* …)` checks: write them as rows of one `outcomes` call from `@shivaedev/test-story/server/outcomes.ts`. `tests/wait-on-events` reports sleeps, timers, `eventually`, Vitest fake timers and `TestClock` adjustments: settle on the engine's own signal, and advance the clock in a kit verb named for the time that passes. Record existing findings with `quality baseline write --rule tests/domain-outcomes --rule tests/grouped-outcomes --rule tests/wait-on-events`.

## 0.23.0 - 2026-10-29

### Changed

- The Biome preset targets Biome 2.6.
- Generated apps format installed files before their initial commit.

### Breaking

- Starter server registrations now declare a `migrations` directory beside `group`, `handlers` and `services`. In existing apps, move each module’s migration directory into its registration, derive the combined loader from registered modules, and delete standalone module migration loaders. Keep migration numbers and the existing ledger unchanged.
- Replace host `jobsClientFactory` and worker `clientFactory` test options with `replacements: Layer.succeed(JobsClientFactory, testing.clientFactory)`. Compose other fake services into that same Layer; module service factories now receive the database URL and optional pool size. `create-app update` merges the starter side of these changes into existing apps for review.
- Starter test PostgreSQL clients now use the app’s camelCase name transforms; remove SQL aliases and `withoutTransform` workarounds from test-support queries that expect camelCase result fields.

## 0.22.0 - 2026-10-29

### Added

- Report unused files, exports and package dependencies, and missing dependencies with the knip-backed `code/unused` rule. Package exports, binaries, scripts, tests, stories and test support supply entry points without a knip config. Run `quality baseline write --rule code/unused` to record existing findings, then remove debt and run `quality baseline tighten` as you repair it.

### Fixed

- The application host constructs services, handlers and routes before listening, so startup connections are refused until requests can be answered.
- Server and HTTP modules import Node platform modules directly to avoid loading Redis during startup.
- Generated apps import Node platform modules directly, and deployment stories allow enough time for their sequential cold processes without a fixed timeout on each startup health probe.
- Keep the minimal generated app on the unused-code gate with its own baseline of existing template debt.

## 0.21.0 - 2026-10-28

### Added

- Application HTTP routes registered through `appHost.routes` can use app services, with route construction errors and missing dependencies retained in the host's types. Generated apps register HTTP routes and static assets through this option.
- Application routes can answer foreign-origin preflights through native `HttpMiddleware.cors`. Host origin restrictions cover the configured RPC path and `/api/auth/*`, including `/api/auth`; other foreign origins still receive 403 there.
- Identity exports `sweepExpiredSessions`, an Effect over the application's SQL client that deletes expired Better Auth sessions and returns the number removed without mounting auth.
- The starter worker sweeps expired auth sessions daily at midnight UTC. New apps and apps using the starter updater receive the schedule.
- `authTestDatabase(pool).expireSessions(userId)` expires only the selected user's sessions; omit the user id to expire every session.
- Register schedule definitions beside queues on the admin Jobs page, with null payloads in failed runs, dead-letter listings and job lookups. Pages with no queues can register handlers and serve health.
- Read stored jobs with null payload schemas through the jobs service without changing queue payload validation.
- Show an empty state in the starter Jobs view when no queues or schedules are registered.

### Breaking

- Call `authTestDatabase(pool).expireSessions()` instead of yielding the `expireSessions` property directly.

## 0.20.0 - 2026-10-27

### Added

- Admin pages declare domain permissions shared by RPC middleware and client route metadata. Generated apps declare one role per file, with explicit grants and one permission fallback page.
- Users with `roles.assign` assign a user's single role from the application's declared role set. Role changes cannot remove the final holder of that permission.

### Breaking

- Replace `OpenAdmin` and `AdminPermission` with each page's domain permission: `ReadUsers`/`UsersPermission` or `ReadJobs`/`JobsPermission`. Custom `adminPage` declarations must pass their own `permissionMiddleware` as `permission`; provide its `permissionLayer` at the server host and use `page.route.permission` with React's `permissionGuard` and `PermissionBoundary`.
- Replace the `UsersPage` singleton with `usersPage(AppAccess)` and register `usersHandlers(UsersPage, AppAccess)`. Pass `roles={AppAccess.Role.literals}` to `UsersView`. Server callers pass `AppAccess` first to `listUsers` and `changeUserRole`.
- Replace `ChangeUserRoles` with `AssignRoles` (`roles.assign`), and handle `LastRoleAssigner` instead of `LastOwner`. User results contain `role` instead of `roles`; `changeRole` takes `{ userId, role }` without `grant`. The fixed `UserRole` Schema is removed; use `AppAccess.Role`.
- Existing generated apps must migrate stored comma-separated roles to one declared role string before running the new app. Preserve every final role assigner's access during that data migration. Run the create-app updater to merge the starter's new role files, imports, server permission Layers and client permission boundary; resolve customized wiring conflicts and install dependencies. The updater does not migrate database values. Bootstrap now creates one `owner` role, whose explicit grants include access to all admin pages.

## 0.19.0 - 2026-10-27

### Changed

- Generated apps depend on `@shivaedev/platform` alone for the framework and on `@shivaedev/test-story` and `@shivaedev/quality` for development, import each piece by its own name, and carry `publicHoistPattern: ["@shivaedev/*"]` in `pnpm-workspace.yaml` so the pieces resolve. `create-app update` merges this setup into an existing app: it removes the direct piece entries the app kept from the template and adds the hoist setting.

## 0.18.1 - 2026-10-26

### Changed

- Generated apps use the latest released starter dependencies.

## 0.18.0 - 2026-10-26

### Added

- Add the admin Users page, native RPC handlers and React view for paginated app users and owner-managed roles. Register `UsersPage` with `usersHandlers` beside Jobs and mount `UsersView` using its bound query and role action.
- Add Platform auth user listing and transactional role changes on the existing Better Auth PostgreSQL schema, with typed owner-only and last-owner failures, change invalidation and actor/timestamp logs.
- Mount Users in the starter and generated apps. Existing apps receive the wiring with `pnpm dlx @shivaedev/create-app@latest update` after these packages are released; review template conflicts and install dependencies. Newly bootstrapped administrators also hold the owner role.
- Provide the shared expected failure schemas and `rejectedField` in `@shivaedev/effect-contract/errors/`, so browser-safe contract consumers can use them without depending on Platform. Tags, schema fields and RPC encoding remain the same.

### Fixed

- Generated app development-server stories await Vite process termination and drain its output before the test scope ends, including when dependency optimization is still running.

### Breaking

- Move all imports from `@shivaedev/platform/errors/taxonomy.ts` to `@shivaedev/effect-contract/errors/taxonomy.ts`, and from `@shivaedev/platform/errors/rejectedField.ts` to `@shivaedev/effect-contract/errors/rejectedField.ts`. The old modules are removed. Add a direct `@shivaedev/effect-contract` dependency if the consuming package does not already declare one. Admin, GitHub, Work Board and Work Fleet public failure types now refer to these shared classes.
- Generated apps use the new imports. The create-app updater applies the starter changes through its usual three-way patch; it does not rewrite imports in app-owned files. Replace both old import paths above in those files when upgrading existing apps.

## 0.17.0 - 2026-10-26

### Added

- Generated apps include a development-server story covering admin routes, role enforcement and native jobs data through the existing RPC proxy.

## 0.16.0 - 2026-10-26

### Added

- Generated apps include app-owned admin navigation, Jobs health, counts, failed and dead-lettered lists, job detail, and an example note-statistics page on the existing protected RPC transport. Jobs views accept retry actions from explicitly retry-enabled registrations and retain the default read-only registration.

### Breaking

- `@shivaedev/create-app`'s starter no longer serves the pg-boss dashboard at `/admin/jobs`; the app-owned admin Jobs views replace it. Existing apps must remove `readOnlyDashboard.ts`, `readOnlyDashboardWorker.ts`, `checkDashboardVersion.ts` and `jobDashboard.ts`, remove the `@pg-boss/dashboard` dependency and catalog pin, and register the admin pages and their handlers on the existing `/rpc` host. Keep admin account provisioning through `admin:create`, `admin.ts` and `createAdmin.ts`.
- `@shivaedev/quality`'s `appViteConfig` leaves `/admin/jobs` on the client router. Apps that still host a server dashboard at that path must add their own Vite `server.proxy` entry for `/admin/jobs` targeting the app host.

## 0.15.7 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.15.6 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.15.5 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.15.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.15.3 - 2026-10-25

### Changed

- Each mounted host owns its in-memory rate-limit buckets and releases them with its scope.
- Starter stories import the application host without resetting modules.
- Application test configuration no longer inlines Better Auth for module resets.

## 0.15.2 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.15.1 - 2026-10-25

### Changed

- `tests/named-values` now accepts zero and status or exit codes.
- Generated apps' stories assert observed items instead of numeric aliases.

## 0.15.0 - 2026-10-25

### Added

- effect-sql records the database release after successful migrations and coordinates worker drain with typed PostgreSQL heartbeat rows.
- effect-pg-boss pauses fetching while the database belongs to another release, finishes active jobs, and resumes when its release owns the database again.
- Platform migration options accept an optional `release` for deployment migration and worker readiness.
- Generated workers step aside for a newer release and drain on SIGTERM, with queue expiry, stop timeout and Railway draining configured together.

## 0.14.1 - 2026-10-25

### Added

- `queryRoute` supplies TanStack Router query loaders and search dependencies, mapping `NotFound` rejections to the route's not-found component.
- `@shivaedev/platform`: `authDatabase` accepts optional `max` and `application_name` pool settings.

### Changed

- Generated starter notes routes use query loaders and show a not-found screen for missing notes, with a link back to the list.
- `@shivaedev/create-app`: Starter stories run the web host and worker with test-sized SQL, authentication and jobs pools.

## 0.14.0 - 2026-10-25

### Added

- `@shivaedev/effect-sql` exports `pendingPostgresMigrations` to read pending ledger migration IDs and names and schema component names and details.
- `@shivaedev/platform` logs migration wait start, periodic progress, completion and timeout through Effect's logger with pending migration and component annotations. `migrations.progressInterval` controls progress logging independently of polling and defaults to 30 seconds.
- Generate the starter foundation without the notes example with `create-app <folder> --minimal`; starter updates preserve the minimal choice.
- Generated apps record and lower Quality debt with `pnpm baseline write --rule <id>`, `pnpm baseline tighten` and `pnpm baseline prune`, with guidance on when to use each command.

### Changed

- `@shivaedev/create-app`'s starter worker uses the host's migration wait logs and keeps its job readiness line.

## 0.13.5 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.13.4 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.13.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.13.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.13.1 - 2026-10-25

### Changed

- Generated apps use the latest released starter dependencies.

## 0.13.0 - 2026-10-25

### Added

- Generated apps record their generator version and can run `create-app update` in a clean Git repository to merge later starter changes, preserve app edits and deletions, and leave listed conflicts for manual resolution without committing.
- Migration options accept schema components beside the numbered loader. Components apply after the ledger commits and report pending work through the same readiness check and host wait loop.
- `pgBossSchema` registers pg-boss installation and upgrades as a schema component, reporting the schema's installed and required versions.
- Quality provides a React application TypeScript preset, shared Vite and Vitest configuration helpers, application hook setup, and the shared application CI command.
- Platform provides configured local database preparation and a development runner for the server, worker and Vite processes.

### Changed

- Generated apps migrate pg-boss through their migration list and start producers and workers with schema migration disabled.
- Generated apps reference their packages’ foundation configuration and helpers so dependency updates carry shared fixes into existing apps.

### Fixed

- Migration-step controllers capture schema-component services when constructed, keeping subsequent migration calls free of external service requirements.

## 0.12.0 - 2026-10-24

### Added

- Contracts expose `application`, a native RPC group for building application handlers without naming the reserved `$changes` stream. Middleware stays attached, and Platform hosts complete the full contract with the stream handler.
- Generated applications build their handlers through the contract's `application` group.
- Quality recognizes client, server and numbered migration folders inside application modules, preserving their runtime boundaries.

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.
- New apps get the notes example as one removable module and fresh migrations. Apps already generated are unaffected.
- Generate apps with Railway 3.16.0.

### Fixed

- Generated apps install the queue schema before publishing application migrations, so workers started before deployment wait for all required schema work.

## 0.11.24 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

### Fixed

- Run the generated app's production web and worker entry points in deployment stories, waiting for the database-backed health check and the worker's existing readiness log.

## 0.11.23 - 2026-10-22

### Fixed

- Generated apps use the same third-party catalog versions as the repository's tested starter.

## 0.11.22 - 2026-10-22

### Fixed

- Generate a standalone catalog aligned with the published framework peers for React, router, Vitest and happy-dom. The generated CI command checks peer dependencies before application checks so incompatible pins fail the published-starter gate.
- Load only the selected web or worker application in the generated deployment-story launcher, matching the production process boundary and avoiding unnecessary web startup work in worker stories.

## 0.11.21 - 2026-10-21

### Fixed

- Generated applications start without Quality baseline debt or a migration lint exception, and migration `0006_auth_admin` creates the admin plugin's auth fields through Better Auth with options pinned in the migration.

## 0.11.20 - 2026-10-21

### Fixed

- Generate apps with the pnpm version used to validate the starter, so setup installs the Quality gate and reaches the initial commit without first provisioning an older pnpm binary.

## 0.11.19 - 2026-10-21

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.18 - 2026-10-21

### Changed

- Require pg-boss 12.38.0 and generate applications with the matching @pg-boss/dashboard 1.12.0.

### Fixed

- Support schema 46 in the PostgreSQL expiry test controls, preserving native supervision and dead lettering.

## 0.11.17 - 2026-10-20

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.16 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.15 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.14 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.13 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.12 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.11 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.10 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.9 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.8 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.7 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.6 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.5 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.4 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.3 - 2026-10-19

### Changed

- Release with updated workspace dependencies.

## 0.11.2 - 2026-10-19

### Changed

- Generated apps use the latest released starter dependencies.

## 0.11.1 - 2026-10-19

### Changed

- Generated apps use stock shadcn Base UI components instead of Radix. In apps generated earlier, re-add badge, button, tabs and tooltip from the Base UI registry and replace `asChild` composition with the `render` prop (for example, `<Button render={<a href="/notes" />}>Notes</Button>`). Use `TooltipProvider`'s `delay` prop instead of `delayDuration`.

## 0.11.0 - 2026-10-18

### Added

- Generated notes apps use repository announcements, host subscriptions and session-owned live queries without application invalidation calls, channel configuration, subscription handlers or `live()` wiring.

## 0.10.2 - 2026-10-18

### Changed

- Generated apps use the latest released starter dependencies.

## 0.10.1 - 2026-10-18

### Changed

- Generated apps use the latest released starter dependencies.

## 0.10.0 - 2026-10-18

### Added

- Generated apps use Platform's shared Better Auth mount and scoped auth database pool instead of carrying their own server implementations. Provider options and RPC session policy stay in the application.
- effect-sql exports `MIGRATIONS_DIRECTORY` and `MIGRATION_FILE_PATTERN` from `migrationConvention.ts`, and `migrationsFromDirectory(root)` to discover the app's sequentially numbered migration files with Effect's filesystem loader.
- create-app ships the starter's discovered `src/server/migrations/` folder and validates its zero-padded sequential filenames when packing the template.
- effect-sql exports `clientOptions(options, { snakeCase? })` and `SqlNameTransforms` from `clientOptions.ts`. New clients configured with this helper use Effect SQL's native camelCase-to-snake_case query names and snake_case-to-camelCase results by default. Pass `{ snakeCase: false }` to preserve native names, or supply native transform functions in the options.
- Platform's app database and app host configuration accept native `transformQueryNames` and `transformResultNames`, so applications can use effect-sql's client options without replacing the host's database layer.

### Changed

- Newly generated applications configure snake_case SQL columns through effect-sql. The starter migrates existing note ownership and word-count columns while retaining camelCase model fields.

## 0.9.0 - 2026-10-18

### Added

- Generated apps include light and dark shadcn tokens that meet WCAG AA for text and focus, follow the system color scheme, and offer a saved System, Light or Dark theme choice. A contrast story checks the stylesheet's text and focus pairs.
- Generated apps include a PostgreSQL story that applies every numbered migration and checks Better Auth's configured plugins need no additional columns or tables.

## 0.8.0 - 2026-10-18

### Added

- Generated apps serve the official pg-boss dashboard at `/admin/jobs`, with admin-only access on pages, data and assets, enforced read-only operation, and the app's existing database configuration. The generated README explains creating an admin and inspecting jobs. Startup checks that the dashboard's bundled pg-boss matches the app's installed version.
- Generated apps include a stock shadcn Base UI Switch and a `LabelledSwitch` pattern that keeps its setting label as its accessible name while displaying On/Off separately.

### Changed

- Generated apps read local database setup configuration inside Effect, use the database names in `DATABASE_URL` and `TEST_DATABASE_URL`, and fail with a typed configuration error when either URL is missing.
- New apps build their sortable notes table on TanStack Table 9: `DataTable` registers row sorting through `tableFeatures`, renders with `FlexRender` and exports `DataTableFeatures` for typed column helpers.
- Generated apps typecheck with TypeScript 7 instead of TypeScript 6, while Quality keeps its own compiler API dependency.

## 0.7.0 - 2026-10-18

### Added

- Generated apps enable Better Auth's admin plugin, migrate its schema on new and existing databases, and provide `pnpm admin:create` to create the first administrator through Better Auth's server API.

### Fixed

- A generated app pins the current published framework versions, including `platform` 0.16.0, `effect-form` 0.5.0, `effect-react` 0.5.0, `effect-service` 0.4.0, `effect-test` 0.6.0, `effect-trpc` 0.8.0, `effect-prisma` 0.10.0, `local-postgres` 0.4.0, `quality` 0.25.0 and `test-story` 0.7.1.

## 0.6.11 - 2026-10-18

### Changed

- New apps include stock shadcn components, a sortable notes data table, Recharts chart primitives, a code preview for added, removed and context lines, and a `quality.config.ts` that preserves CLI-owned components while checking application code.
- Generated applications point to the shared `story-testing` skill for writing and reviewing stories and their test kits.

## 0.6.10 - 2026-10-18

### Fixed

- Align published framework dependencies with the current releases.

## 0.6.9 - 2026-10-18

### Fixed

- Generated apps log terminated idle Better Auth database connections at debug and continue serving queries on a fresh connection.
- Keep nested README.md, AGENTS.md, CLAUDE.md and published-versions.json files in generated apps while excluding the starter's root maintenance files.

## 0.6.8 - 2026-10-17

### Fixed

- Generated app READMEs describe the variables each process needs and web's ownership of Railway pre-deploy migrations.
- Creating an app without a configured Git identity no longer stalls for seconds while Git guesses an email from the host name. The initial commit uses the Create App identity unless Git's `user.name` and `user.email` settings or the `GIT_AUTHOR_*` variables provide one; `EMAIL` and host-name guesses no longer count.
- Keep saved notes and the empty-list message visible without an initial loading message while the generated app refreshes its notes list.
- A generated app pins the current published framework versions, including `platform` 0.14.2, `effect-prisma` 0.9.2, `effect-test-sql` 0.5.2, `local-postgres` 0.3.0 and `quality` 0.23.0.

## 0.6.7 - 2026-10-17

### Fixed

- A generated app gets its own named README and framework guidance, with `CLAUDE.md` linked to `AGENTS.md`, without template maintenance files or names.
- A generated app uses matching development and test database names in both environment files, reads only `TEST_DATABASE_URL` for tests, and includes only existing TypeScript paths.
- A generated app keeps non-secret files and its installed lockfile at mode `0644`, with `.env.local` at `0600`, and pins the current published framework versions.
- A generated app logs a warning when PostgreSQL terminates an idle Better Auth connection, instead of crashing the process with an uncaught pool error.

## 0.6.6 - 2026-10-17

### Changed

- New apps start on `@shivaedev/effect-test-sql` 0.5.1, whose migration steps accept zero-padded migration names as written.

## 0.6.5 - 2026-10-17

### Changed

- New apps start on `@shivaedev/effect-pg-boss` 0.8.0, which bounds each batched job by its own expiry deadline.

## 0.6.4 - 2026-10-17

### Changed

- Generated apps use effect-test-sql 0.5.0, whose `migrationSteps` lets tests seed rows between migrations to check backfills.

## 0.6.3 - 2026-10-17

### Fixed

- Generated apps use effect-pg-boss 0.7.1 so one failing job no longer fails or retries the other jobs in its batch.

## 0.6.2 - 2026-10-17

### Changed

- Generated apps use effect-pg-boss 0.7.0: workers drain backlogs in batches without waiting for the polling backstop, and job handlers queue follow-up jobs through their worker's own client.

## 0.6.1 - 2026-10-17

### Fixed

- Construct Better Auth through the shared host's deferred application Effect after database readiness, with schema validation explicitly enabled to report real auth-column drift.
- Generated apps use Platform 0.14.1 to redact URL query values, fragments and userinfo in exported traces. Platform 0.13.0 and 0.14.0 exported URL query values; apps with tracing enabled should upgrade.

## 0.6.0 - 2026-10-17

### Changed

- Generated apps control Better Auth rate limiting through Effect Config `AUTH_RATE_LIMIT_ENABLED`, enabled by default in every environment. Client-IP and rate-limit stories use the ordinary in-process host, including coverage with the switch disabled.

### Fixed

- A generated app’s worker and `pnpm migrate` command need only `DATABASE_URL`; shared migrations derive Better Auth’s schema without constructing an auth instance.
- A generated app runs migrations in web’s Railway pre-deploy step. Web and worker check the schema at startup without migrating; an outdated schema prevents authentication, HTTP and jobs from starting. The migrate command is idempotent.
- A generated app’s worker logs its applied-migrations check and readiness to take jobs through Effect’s logger.
- A generated app’s Railway TypeScript configuration runs migrations only in web’s pre-deploy container and gives the worker only `DATABASE_URL`; web’s healthcheck uses the database-backed `/health` route.
- Generate an app with aligned framework versions, including `effect-sql` 0.5.0 and its matching SQL test package, so framework dependencies do not install conflicting versions.
- A generated app registers producer queues and their dead-letter queues through `effect-pg-boss` queue definitions. Note writes enqueue independently after their transaction and log queue failures without failing the saved write; the starter no longer supplies a transactional database adapter.
- Generated apps can select the auth client IP header with `AUTH_CLIENT_IP_HEADER`, still gated by `TRUSTED_PROXY`. Railway uses `x-real-ip` so different visitor IPs have separate auth rate-limit buckets and the same visitor IP shares a bucket across changing `X-Forwarded-For` values. Other deployments keep the `x-forwarded-for` default.

## 0.5.0 - 2026-10-17

### Added

- Generated apps include a DOM story that signs up, signs out, signs in and reads Better Auth cookie sessions against the real PostgreSQL host, using `@shivaedev/test-story`.
- Generated apps use Platform 0.13.0 and export Effect spans from the host and word-count worker when standard OTLP endpoint variables are set.

## 0.4.2 - 2026-10-16

### Fixed

- A generated app excludes `@shivaedev/*` from pnpm's release-age wait so framework releases can install immediately, while third-party packages keep pnpm's default wait.

## 0.4.1 - 2026-10-16

### Fixed

- Generated apps use `TRUSTED_PROXY` for Better Auth client IP rate limiting and the host's forwarded authority. Auth ignores forwarded IP headers from untrusted peers, and trusted visitors have separate sign-in buckets, including with mapped IPv6 CIDRs such as `::ffff:127.0.0.0/104` and appended forwarding chains.

## 0.4.0 - 2026-10-16

### Added

- Initialize a generated app's Git repository with one commit after installation when Git is available and no repository encloses the destination; `--no-git` skips initialization.
- Include a GitHub Actions workflow that runs the generated app's lint, typecheck, build and PostgreSQL tests through its `ci` script.
- Include Railway TypeScript infrastructure configuration for PostgreSQL, web and worker services, deployment migrations and an HTTP health check, with a CLI deployment walkthrough in the quickstart.
- Run setup after Git initialization to install dependencies and Quality's pre-commit hook before the initial commit; failed lint or typecheck gates block that commit.
- Include `setup` for dependencies and checkout hooks, and `ready` for the same lint, typecheck, build and test gate as CI.

## 0.3.0 - 2026-10-16

### Added

- Generated apps include a story kit for authenticated HTTP and PostgreSQL tests, plus screen and migration stories, with guidance to extend the kit for new features.

## 0.2.2 - 2026-10-16

### Changed

- Generated apps use Platform 0.9.0 and read signed-in user profiles through `SessionUser`, including a `notes.whoami` query without auth-table SQL.

## 0.2.1 - 2026-10-14

### Changed

- New applications start on Platform 0.8.0 and Better Auth 1.7.7.

### Fixed

- New applications pin happy-dom 20.14.6, which fixes a cookie scope forgery vulnerability. The template still pinned 20.11.2.

## 0.2.0 - 2026-10-13

### Changed

- New applications start on Effect 4.0.4 and Vitest 5.0.3.

## 0.1.3 - 2026-10-13

### Added

- Generated apps can open, edit and delete notes. Versioned writes reject stale edits and deletes, while the editor retains drafts through live refreshes and conflicts.
- Upgrade existing starter notes with a numbered version-column migration and use the notes repository for the word-count worker.

### Fixed

- Generated apps keep database setup in the server runtime so it passes the pinned Quality runtime checks.

## 0.1.2 - 2026-10-13

### Added

- Generate a git-ignored `.env.local` with a fresh authentication secret and app-specific development and test database URLs without overwriting existing files.
- Generated apps prepare both local PostgreSQL databases with `pnpm db:setup` before `pnpm dev`, and load `.env.local` when running `pnpm test`.

### Fixed

- Generated development server and worker processes use installed JavaScript package exports instead of workspace source conditions.

## 0.1.1 - 2026-10-13

### Added

- Generated applications include a PostgreSQL migration upgrade check for their notes model, using `@shivaedev/effect-test-sql@0.2.0`.

## 0.1.0 - 2026-10-13

### Added

- Create and install the maintained starter with `pnpm create @shivaedev/app <folder>`, using exact published Platform versions, refusing nonempty folders, and printing environment and development steps.
