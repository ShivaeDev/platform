# Story kits

For someone who starts a kit for an engine that is no page of an app, or changes how one starts. A kit for a new screen is in the [README](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#start-a-kit-for-a-new-screen).

## The smallest kit

An engine is anything that a story can start and move:

```ts
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const mill = storyKit({
	create: () => ({ sacks: 0, sails: "furled" }),
	name: "mill",
	stages: ["yard"],
	verbs: (state, story) => ({
		grinds: (sacks: number) => {
			story.tell(`the miller grinds ${sacks} sacks`);
			state.sacks += sacks;
		},
		sacks: () => state.sacks,
	}),
});

export function sailsAreTurning() {
	return mill.trait("yard", "the sails are turning", (state) => {
		state.sails = "turning";
	});
}
```

`create` and a trait may be generators that yield Effects. Open services there and keep them on the engine: a verb that builds its own tests a different one.

## The hooks of a kit

`storyKit(definition)` from `@shivaedev/test-story/server/storyKit.ts` infers the types of the engine, the stages, the verbs and the services from one definition.

A story runs its hooks in this order: `around` opens, `create` runs, then each stage applies its traits and runs its `after` hook, then the body runs. Everything that these open closes in reverse order when the story ends, however it ends.

| Hook                   | What it is for                                                                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                 | What failures call the engine, and the start of every test's name: `Bakery Story: …`.                                                                                                           |
| `create()`             | Starts a fresh engine for each story.                                                                                                                                                           |
| `stages`               | The order in which traits are applied. Put a stage before the ones that need what it makes; the order in the spec does not matter.                                                              |
| `after`                | One hook per stage, for what follows from that stage's traits. It runs even when a story names none of them. When it returns an Effect `Context`, later stages and the body get those services. |
| `verbs(engine, story)` | The verbs and readouts that the spec receives.                                                                                                                                                  |
| `inspect`              | What a failure shows of the engine. For a page, return `pageState(root)`, its text and what stands in its fields. Without it, the failure prints a short summary. Leave secrets out.            |
| `layer`                | The services that hooks, traits and bodies use. A test file opens it once and its stories share it. A hook or trait that needs a service it does not provide does not compile.                  |
| `around(effect)`       | Wraps the whole story, for example in a database of its own.                                                                                                                                    |
| `clock`                | Where the story's clock starts: 0 ms unless you pass a UTC `DateTime`. A story's own `clock` option wins.                                                                                       |
| `run`                  | For an engine that moves in steps; see [below](#an-engine-that-moves-in-steps).                                                                                                                 |
| `runIf`                | A requirement `{ configured, requirement }` for all stories of the kit. When it is not met, the stories are skipped before anything starts, and one line says what to set.                      |
| `outbound`             | Sends requests for outside hosts to a fake; see [HTTP](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#send-outside-requests-to-the-fake).                     |

`create`, `after`, `inspect` and the functions in `run` can each be a plain function, a generator, or a function that returns an Effect.

Every story also has Effect's crypto services with a fixed random seed, so a command that makes an invite code makes the same one each time. UUIDv7 and ULID read the clock as well; pin it to state a complete value.

## An app on its own database

Keep one application kit in the app's `test-support/`, and give a screen or a feature its own kit on top of the same host. The starter's [application kit](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/application.ts) starts the real host with a fake outside service, and its people talk to it over HTTP:

```ts
export const app = storyKit({
	...postgres,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const sourceApi = yield* fakeHttpService({
			routes: { post: { path: "/posts/:id", reply: () => ({ body: { title: "A note from outside" } }) } },
		});
		yield* routeOutbound({ "jsonplaceholder.typicode.com": sourceApi.url });
		const host = yield* startHost();
		const visitor = yield* notesRequests(yield* httpVisitor(host.baseUrl));
		return { host, people: new Map([["visitor", visitor]]), sourceApi };
	},
	name: "app",
	stages: ["accounts", "source"],
	verbs: ({ people, sourceApi }, story) => appVerbs(people, sourceApi, story),
});
```

`postgres` is [`appTestDatabase(app)`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits). It gives each story a copy of the migrated database, so the host and the worker commit for real. It drops the copy after both have closed. `startHost`, `notesRequests` and `appVerbs` are the app's own.

- **The clock starts now** because Better Auth reads the wall clock and would call a session from 1970 expired.
- **A repository on one connection** can use `withTestTransaction` instead, which rolls back and is faster. A story whose traits choose an empty or a migrated database uses [`storyDatabase`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits): return its `acquire` from the `after` hook of a database stage, before the stage that starts the app. [test-sql](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md) explains all three.

## One host for the whole file

Starting a host and a database takes longer than most stories. When the stories only follow people who use the app, start both in the kit's `layer`, which a spec file opens once, and give each story people that no other story has:

```ts
class SharedHost extends Context.Service<SharedHost, NotesServer>()("app/test-support/SharedHost") {}

export const notes = storyKit({
	*create() {
		const host = yield* SharedHost;
		return { host, people: yield* host.newPeople };
	},
	layer: Layer.effect(SharedHost, openHost()).pipe(Layer.provide(postgres.layer)),
	name: "notes app",
	runIf: postgres.runIf,
	stages: ["people"],
	verbs: ({ host, people }, story) => noteVerbs(host, people, story),
});
```

`newPeople` is the app's own. It counts the stories, so that `alice` has the address `alice.1@app.test` in the first story and `alice.2@app.test` in the second, and it clears what everybody sees, such as a shared list. The [phone kit](https://github.com/ShivaeDev/platform/blob/main/packages/native/src/test-support/shell/story.ts) of `native` works this way.

Keep a host per story when the story starts, stops or configures it, or when it is about everybody's rows, such as a list of all users. The clock is another reason: the shared host was started outside the story and does not follow the story's clock.

## A library package

A library has an engine too: its own services. `create` or a trait opens the real ones, each verb calls one thing from the public API, and a fake stands only where the package talks to the outside. The [backfill kit](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/src/test-support/migrationStory.ts) in `test-sql` is an example.

## Join two kits

When one story crosses two features that have their own kits, join the kits:

```ts
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { bakery } from "./bakery.ts";
import { mill } from "./mill.ts";

export const village = storyKit({ extends: [mill, bakery], name: "village" });
```

A story of `village` takes traits from both and receives the verbs of both. The engines start from left to right, then the stages run in the same order. Engine fields, verb names and stage names must be different in every kit; a double name does not compile, and the error says which one it is. Each kit's `runUntil` still steps its own engine.

## An engine that moves in steps

A simulation does nothing until somebody moves it. Its `run` hook says how, and a verb calls `story.runUntil(condition, { maxSteps })`:

```ts
run: {
	diagnose: stillWaiting,
	failed: ovenTrouble,
	maxSteps: 60,
	*step(state, tell) {
		state.minute += 1;
		state.dough -= 1;
		state.loaves += 1;
		tell(`${state.minute}m a loaf comes out of the oven`);
	},
},
verbs: (state, story) => ({
	bakesEverything: () => story.runUntil((current) => current.dough === 0),
	loaves: () => state.loaves,
}),
```

- `step(engine, tell)` moves the engine once and tells what happened.
- `failed(engine)` returns a sentence when the engine is broken for good. The story then fails with that sentence, even when the condition holds as well.
- `maxSteps` ends a run that never gets there, and `diagnose(engine)` says why it has not.

The condition is checked before each step, so a run that is already done takes none. A typed failure of `step` stays a typed failure that the story can expect.

## More than one start in a story

Every body also receives `story`. `yield* story.apply(traits)` gives the running engine more traits. `yield* story.restart(traits)` starts a second engine from the same kit and returns its verbs; the first one stays readable, so a story can compare them.

```ts
const second = yield* story.restart([ovenIsLit(), hasDough(2)]);
yield* second.bakesEverything();

expect(second.loaves()).toBe(2);
```

## Answers in your own words

`answered(effect)` from `@shivaedev/test-story/server/answers.ts` names a failure by its tag or its message. A kit whose domain has better words gives `captureOutcome(effect, renderers)` from `@shivaedev/test-story/server/captureOutcome.ts` its own `onSuccess`, `onFailure`, `onDefect` and `onInterrupt`. `answerOf` and `renderOutcome` do the same for an `Exit` that the kit already holds.

## Git in a temporary folder

Git reads the developer's own configuration, and inside a hook it even works on the outer repository. Run each git command of a kit through `isolatedGit` from `@shivaedev/test-story/server/isolatedGit.ts`, so that it behaves the same everywhere:

```ts
const run = yield* isolatedGit(repository, ["-c", "user.name=Story", "-c", "user.email=story@example.com", "commit", "--quiet", "--message", "Add the README"]);
if (run.exitCode !== 0) {
	return yield* Effect.die(new Error(`git commit failed: ${run.stderr}`));
}
```

It succeeds whatever the exit code is, so check it. The kit's `layer` must include `NodeServices.layer` from `@effect/platform-node`. A third argument hands variables to git on purpose, such as `{ GIT_CONFIG_GLOBAL: guardConfig }`.

A program under test that runs git itself needs the same protection: `isolatedGitCommand(["pnpm", "install"])` gives you a command line to spawn, and `isolatedGitEnvironment()` the variables for a spawn's `env`.

## What a failure can and cannot show

- `inspect` runs before the story's resources close, so it may read them. Only when the cleanup itself fails does it run afterwards.
- State longer than 2,000 characters goes to a file in `node_modules/.cache/test-story/`, and the failure names it.
- A failure of the kit's `layer` comes before any story, so it prints no story.
- A story also fails when Effect logs `Unhandled error in atom finalizer` while it runs or closes. A kit that replaces `console.log` hides that line; let it call through.
