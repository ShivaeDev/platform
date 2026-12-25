# {{appName}}

This application runs on the ShivaeDev framework: Effect services and SQL on the server, native RPC contracts shared with React, and application-owned UI and authorization policy. Keep failures typed and preserve scope, interruption, transactions and authorization across boundaries. Prefer native Effect composition and the framework's existing APIs over a second path or helpers that hide them.

The framework comes through `@shivaedev/platform`, and tests through `@shivaedev/test-story` and `@shivaedev/test-kits`: import each piece by its own name, and list no piece beside the entry point that brings it.

An `admin/` path segment means admin-only code. Put wholly admin-only modules under `src/modules/admin/<name>`. Admin-only declarations, reads and views for a member module stay in its `admin/`, `server/admin/` and `client/admin/` folders. Each module reads only its own tables; compose another module’s exposed operations for its data. Paths show intent; permissions enforce access.

Write an operation once: a file under `<module>/server/` that exports a `query` or `command` with `payload` (when it has input) and a generator `*run` that yields its services and returns the public shape. Its success and rejections are never written: `pnpm generate` derives them from `run` into the module's wire. A repository announces what it wrote by itself; only a write that no repository sees needs `invalidates`, or `commandResult` inside `run` when the keys depend on what `run` did. The module file lists the operations with `defineModule` and passes the wire from `#generated/...`; it lists no services, because the compiler reads them from what each `run` yields and checks that the module's registration provides them. Client code imports the module's contract from `src/generated`, which is written by `pnpm generate`, never edited and never committed. Map a constraint violation in `run` only when the operation knows what it means; anything unmapped answers `InternalServerError`.

A server module exports its registration from `server/registration.ts`, written `satisfies AppModule`. Its folder registers it, so never list a module by hand. Keep numbered migrations in the module’s server folder and use the next number across all modules.

Tests start the real host through `src/test-support/host.ts`. A fake replaces a port through the host's `replacements`, a single Layer that is merged over the real services. Add ports as Effect services instead of adding one host option per port.

## Is it needed?

Decide whether a change is needed before you decide how to build it. For a guard, retry, limit, option or test, name the person who meets the case, the ordinary day on which they do, and what happens if you do nothing. What is rare and puts itself right, by itself or after a reload or a second try, gets no code, no test and no mention. Who may see or do what, a stranger's input and lost data always count. The [worth-it skill](.agents/skills/worth-it/SKILL.md) helps with the cases in between, in a review too.

## Screens

A page reads its data with `queryRoute`, and a part of a page with `useQuery` inside `QueryView`, which shows that the data is loading or could not be read. Give both one look for the whole app, as `queryLoading` and `queryFailure` in `src/client/routing.tsx`. Each component gets its client with `useClient(Contract)`, as in `useQuery(useClient(Notes).list.query())`, and the app's sign-in actions with `useAuth()`; nothing hands either down as a prop. Never show an error or a "Refreshing…" beside data: a refresh that fails is a notice, which the framework publishes. A sheet or dialog about one row keeps the row's id in state and reads the row from the query, so it follows changes and closes when the row is gone.

A ternary, `&&`, `||` or `??` never picks JSX. Extract a component that receives the data, decides with an `if` and an early return, and returns `null` when there is nothing to show. Name it after what the screen shows, not a general `<Show when={…}>`.

## Development

`pnpm dev` prepares the local databases and starts development, `pnpm format` repairs formatting, and `pnpm ready` runs lint, typecheck, build and tests. A server change needs a real PostgreSQL and HTTP story; a form change needs a happy-dom story. After you change a screen, look at it: `pnpm db:seed` once, then `pnpm browser-check --page /account --as user@demo.test` beside `pnpm dev`. It takes pictures as a phone and as a computer, and [`--against`](https://github.com/ShivaeDev/platform/tree/main/packages/browser-check#compare-old-with-new) compares them with earlier ones.

Write and review stories using the [story-testing skill](.agents/skills/story-testing/SKILL.md). Write about one story for each thing a person does in the app, on the real host; the framework's own behavior is proven in its packages. Extend the kits in `src/test-support` and in each module's `test-support` with domain traits, actions and readouts. The skills are copies that `pnpm skills:sync` writes: run it after changing the skills dependency, and commit them.

Fix every Quality finding you can before recording debt. When a finding misreads your code, report it to Platform with the file, lines and what Quality would need instead of leaving it as debt. The README has the baseline commands.

Read the [README](README.md) for setup and deployment, the [framework docs](https://github.com/ShivaeDev/platform/blob/main/docs/framework/README.md) for design boundaries, and the [quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md) for the application workflow. Never skip the pre-commit hook.
