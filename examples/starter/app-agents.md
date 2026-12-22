# {{appName}}

This application runs on the ShivaeDev framework: Effect services and SQL on the server, native RPC contracts shared with React, and application-owned UI and authorization policy. Keep failures typed and preserve scope, interruption, transactions and authorization across boundaries. Prefer native Effect composition and the framework's existing APIs over a second path or helpers that hide them.

Shared declarations in the app and its modules stay browser safe. PostgreSQL, migrations and services belong in their server folders; screens, routing and forms belong in their client folders. The foundation composes the app host and router. Keep this app's dependency catalog and TypeScript configuration self-contained. The framework comes through `@shivaedev/platform`, and tests through `@shivaedev/test-story` and `@shivaedev/test-kits`: import each piece by its own name, list no piece beside the entry point that brings it, and keep `publicHoistPattern` in `pnpm-workspace.yaml`, which makes the pieces resolvable.

An `admin/` path segment means admin-only code. Put wholly admin-only modules under `src/modules/admin/<name>`. Admin-only declarations, reads and views for a member module stay in its `admin/`, `server/admin/` and `client/admin/` folders. Each module reads only its own tables; compose another module’s exposed operations for its data. Paths show intent; permissions enforce access.

Write an operation once: a file under `<module>/server/` that exports a `query` or `command` with `payload` (when it has input) and a generator `*run` that yields its services and returns the public shape. Its success and rejections are never written: `pnpm generate` derives them from `run` into the module's wire. A command's `invalidates` sees only the payload; keys that depend on what `run` did go through `commandResult` inside `run`. The module file lists the operations with `defineModule` and passes the wire from `#generated/...`; it lists no services, because the compiler reads them from what each `run` yields and checks that the module's registration provides them. Client code imports the module's contract from `src/generated`, which is written by `pnpm generate`, never edited and never committed. Map a constraint violation in `run` only when the operation knows what it means; anything unmapped answers `InternalServerError`.

A server module exports a registration with `migrations` (its directory path), `module` and `services` from its `server/registration.ts`, written `satisfies AppModule`. Its folder registers it: `pnpm generate` lists every such registration in `src/generated/server/modules.ts`, and `src/server/modules.ts` composes that list with the foundation, so never list a module by hand. The foundation derives migrations from those registrations. Keep numbered migrations in the module’s server folder and use the next number across all modules.

Tests start `webHost({ ...app, replacements }, web)` or `workerHost({ ...app, replacements })`, where `replacements` is a single Layer. Compose fake ports with `Layer.mergeAll` and `Layer.succeed`; the host merges them over the real services. Replace `JobsClientFactory` from `@shivaedev/jobs/server/JobsClientFactory.ts` through that Layer for controlled queue clients. Add ports as Effect services instead of adding one host option per port.

## Is it needed?

Decide whether a change is needed before you decide how to build it. For a guard, retry, limit, option or test, name the person who meets the case, the ordinary day on which they do, and what happens if you do nothing. What is rare and puts itself right, by itself or after a reload or a second try, gets no code, no test and no mention. Who may see or do what, a stranger's input and lost data always count. The [worth-it skill](.agents/skills/worth-it/SKILL.md) helps with the cases in between, in a review too.

## File names

`files/named-after-export` keeps the export’s full name while the file name omits words already supplied by any folder above it. In `spaces/client/`, a component exporting `CreateSpace` lives in `Create.tsx`: `spaces/` supplies “Space” even across the intervening `client/` folder. Keep the export named `CreateSpace`; `CreateSpace.tsx` would repeat a folder name.

## Reading data on a screen

A page reads its data with `queryRoute`, and a part of a page with `useQuery` inside `QueryView`, which shows that the data is loading or could not be read. Give both one look for the whole app, as `queryLoading` and `queryFailure` in `src/client/routing.tsx`. Never show an error or a "Refreshing…" beside data: a refresh that fails is a notice, which the framework publishes. A sheet or dialog about one row keeps the row's id in state and reads the row from the query, so it follows changes and closes when the row is gone.

## React rendering

A ternary, `&&`, `||` or `??` never picks JSX; Quality reports it wherever it stands. Extract a component that receives the data, decides with an `if` and an early return, and returns `null` when there is nothing to show. Name it after what the screen shows, not a general `<Show when={…}>`. An item inside `.map` gets a component of its own. Conditional attributes such as `className` and labels such as `{on ? "On" : "Off"}` are accepted.

Before: `<main><h1>Orders</h1>{failure && <p role="alert">{failure}</p>}</main>`. After:

```tsx
function OrdersFailure({ failure }) {
	if (!failure) return null;
	return <p role="alert">{failure}</p>;
}

function Orders({ failure }) {
	return (
		<main>
			<h1>Orders</h1>
			<OrdersFailure failure={failure} />
		</main>
	);
}
```

## Development

Run `pnpm run setup` after cloning to install dependencies and the pre-commit hook. Use `pnpm dev` to prepare the local databases and start development, `pnpm test` for the app's tests, `pnpm format` for formatting, and `pnpm ready` for lint, typecheck, build and tests. Set `TEST_DATABASE_URL` to a dedicated PostgreSQL database whose role can create disposable test databases. A server change needs a real PostgreSQL and HTTP story; a form change needs a happy-dom story.

Quality accepts colocated `<file>.test.ts` for a source file and `<behaviour>.spec.ts` for a behaviour. Use at most one modifier before `.test` or `.spec`:

- `dom`: React rendering and browser interactions in happy-dom, with `.tsx` when needed.
- `slow`: expensive integration stories, run explicitly with `--project slow`.
- `unit`: pure functions that reach no I/O, engine or mocks.
- `typecheck`: compiler-only type assertions, excluded from Vitest; `@ts-expect-error` belongs in `*.typecheck.test.ts`.

See [test-story](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme) for how to write a story and build a kit.

Write and review stories using the [story-testing skill](.agents/skills/story-testing/SKILL.md), shipped by `@shivaedev/skills`. It is the source of the rules for observable evidence, boundary-driven setup, verbs and readouts, assertions, jobs, framework gaps, faked preconditions, database isolation and running one spec. Run `pnpm skills:sync` after changing the skills dependency and commit the managed copies; `pnpm lint` checks them for edits. Write about one story for each thing a person does in the app, on the real host; the framework's own behavior is proven in its packages. Extend the kits in `src/test-support` and in each module's `test-support` with domain traits, actions and readouts.

Fix every Quality finding you can before recording debt. Run `pnpm baseline write` to record every current finding, or add repeated `--rule <id>` options to select rules. The output names rules and counts, marking rules absent from the previous baseline as new. Review each case of those new rules and report any misread to Platform with the file, lines and what Quality would need instead of leaving it as debt. After repairs, run `pnpm baseline tighten` for changed files or `pnpm baseline prune` for every entry. Commit checks and CI still reject findings the baseline does not cover.

Read the [README](README.md) for setup and deployment, the [framework docs](https://github.com/ShivaeDev/platform/blob/main/docs/framework/README.md) for design boundaries, and the [quickstart](https://github.com/ShivaeDev/platform/blob/main/docs/framework/quickstart.md) for the application workflow. Never skip the pre-commit hook.
