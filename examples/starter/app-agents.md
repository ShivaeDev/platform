# {{appName}}

This app is written in Effect on the ShivaeDev Platform: services and SQL on the server, commands and queries that the screens call with their types, screens on Effect UI, and its own look and rules about who may do what. Use what Effect and Platform bring before you write a helper or a second way. Failures stay typed, and scope, interruption, transactions and authorization stay intact across every boundary.

The packages come through `@shivaedev/platform`, `@shivaedev/test-story` and `@shivaedev/test-kits`. Import each by its own name, and do not list it in `package.json`.

## Where to read

`node_modules/@shivaedev/platform/docs/README.md` names the package for each job, and each package has its `README.md` and `docs/` in `node_modules/@shivaedev/<package>/`. Those fit the versions that this app has. A link to `github.com/ShivaeDev/platform/blob/main/packages/<package>/…` leads to the same file in its newest version, so open the one in `node_modules`.

- **Asked to update:** commit, run `pnpm dlx @shivaedev/create-app@latest update`, do what it lists, and finish with `pnpm ready`. CI has tested your last commit, so run no tests before the update. `pnpm update` raises the packages without the rest.
- **Asked to put it online:** follow `node_modules/@shivaedev/deploy/docs/first-deploy.md`.
- **Something fails in the running app:** "Find out what went wrong" in the README of `server` says where to look.

## Is it needed?

Decide whether a change is needed before you decide how to build it. For a guard, retry, limit, option or test, name the person who meets the case, the ordinary day on which they do, and what happens if you do nothing. What is rare and puts itself right, by itself or after a reload or a second try, gets no code, no test and no mention. Who may see or do what, a stranger's input and lost data always count. The [worth-it skill](.agents/skills/worth-it/SKILL.md) helps with the cases in between, in a review too.

## Modules

A folder under `src/modules` is found by its files, so you list it nowhere. `pnpm dlx @shivaedev/create-app resource <name>` writes the first version of one, and `node_modules/@shivaedev/platform/docs/add-a-feature.md` goes through it.

- **An operation is one file** under `<module>/server/`: a `query` or `command` whose `*run` yields what it needs and returns what the browser may see. Its result and its failures are derived from `run`, so write them nowhere else.
- **Client code imports the contract from `src/generated`,** never the module file. `pnpm dev` and `pnpm generate` write that folder; it is not edited and not committed.
- **A file is named after its main export, without the words its folders already say:** `BooksRepository` is in `books/server/Repository.ts`. The singular counts as well, so `bookFilter` is in `books/client/filter.ts`. To find a file, search for its export, or for the folder and the rest of the name.
- **Every table that belongs to somebody says so in its model:** `owner` marks the column of a person, `sharedWith` that of a group. Then a read, a change or a delete that names neither does not compile, and `anyone` says that everybody is meant. Nothing reports a mark that is missing or a wrong name, so take the person from `SessionUser` and the group from their membership, never from the payload. `node_modules/@shivaedev/platform/docs/security.md` lists what else nobody checks for you.
- **A repository announces what it wrote.** Only a write that no repository sees needs `invalidates`, or `invalidateOnCommit` inside `run`.
- **Map a constraint violation only where the operation knows what it means.** Everything else becomes an `InternalServerError` by itself.
- **A module reads its own tables.** For another module's data, use the operations it offers.
- **Migrations share one row of numbers** across all modules.
- **Code only for admins has `admin/` in its path:** a whole module in `src/modules/admin/<name>`, or the `admin/`, `server/admin/` and `client/admin/` folders of a member module. The path shows the intent, and the permission enforces it.

## Screens

A page is one file that exports a `page`: its address, who may see it, what it reads and what it draws. Read `node_modules/@shivaedev/platform/docs/pages.md` before you write one. `pnpm generate` adds it to the app, so only its link in `src/client/MainMenu.ts` is written by hand.

- **Reading:** `queries` of the page, or of a `part`, for a piece of a page and for a menu. The page draws no loading and no failure of a read, because the app does.
- **Pressing:** `Button(h, "Delete", { asks, runs: send(api.books.delete, { id }) })` of [`kit`](https://github.com/ShivaeDev/platform/tree/main/packages/kit#readme) asks, waits and says what went wrong. `Dialog` and `Menu` take the button that opens them, so no state remembers what is open.
- **Filling in:** `form(api.books.create, (book, { save }) => [book.title("Title"), save("Add")])` of [`form`](https://github.com/ShivaeDev/platform/tree/main/packages/form#readme) takes its checks and its fields from the command.
- **Going somewhere:** `AppRoute.BookPage.href({ params })`, never an address as text. What is no link uses `goTo`. What somebody filters or opens stands in `search`.
- **Remembering:** `state` of the page or of a `part`, changed with `set`. Only what draws on a canvas, follows a pointer or counts time is an `Html.component`.

`api` comes from `src/client/api.ts` and is not handed on. The look of all screens is `src/client/main.css`.

## Limits you meet in the lint

- **Size:** a file has at most 150 lines, a test file 300. Code stays below eight tabs of indentation, and a page below twelve. When a page gets deeper, give the rows of a list a function of their own. A file that grows longer does two jobs.
- **Comments:** at most two in a file, each saying why.
- **Types and failures:** no `any`, no `as` except `as const`, no `try` and no `fetch`. Decode with Schema, fail in the error channel, and call an outside API with `makeApiClient` of `http`.
- **Catch a failure by its name.** `Effect.option`, `Effect.ignore` or `orElseSucceed` around a read of the database would show an outage as an empty list.
- **SQL** takes a value as `${value}`, never through `sql.unsafe`.
- **A route of your own** is `httpRoute(method, path, who, handler)` of `identity`, where `who` is `"signedIn"`, a permission or `"anybody"`. Most data needs none: write an operation.
- **No second library for a job that Platform does,** such as state, forms, HTTP, schemas, tables, sign-in, jobs, mails or tests. The finding names what to use. It does not see a limit, a retry or a shared error that you write yourself, so look at `rate-limit` and `errors` first.
- **A test ends with what somebody sees.** A story is `*.spec.ts`, and a plain test of `history.ts` is `history.unit.test.ts`.

## Before you push

`pnpm dev` runs the app, `pnpm format` repairs what it can and names every finding it leaves to you, so run it before the tests. `pnpm ready` runs everything that CI runs. The [README](README.md) has the other commands. Never skip the pre-commit hook.

Write about one story for each thing a person does, on the real host, with the [story-testing skill](.agents/skills/story-testing/SKILL.md). Platform proves its own behavior. Extend the kits in `src/test-support` and in each module's `test-support`. A fake replaces a port through the `replacements` of `src/test-support/startHost.ts`; give the thing to replace a service of its own instead of the host an option.

After you change a screen, look at it: `pnpm db:seed` once, then `pnpm browser-check --page /account --as user@demo.test` beside `pnpm dev`. It waits for an app that is still starting, so you need no pause in between. It takes pictures as a phone and as a computer, and [`--against`](https://github.com/ShivaeDev/platform/tree/main/packages/browser-check#compare-old-with-new) compares them with earlier ones.

Fix a Quality finding before you think of recording it. When it misreads your code, report it to Platform with the file and the lines.

The skills in `.agents/skills` are copies: `pnpm skills:sync` writes them after an update of the package, and you commit them.
