# Story kits

For someone who starts a kit for an engine that is no page of an app, or changes how one starts. A kit for a new screen is in the [README](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/README.md#start-a-kit-for-a-new-screen).

## The smallest kit

An engine is anything that a story can start and move. This one is plain data:

```ts
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const mill = storyKit({
	create: () => ({ sacks: 0, sails: "furled" }),
	name: "mill",
	stages: ["yard"],
	verbs: (state) => ({
		grinds: (sacks: number) => {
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

`create` and a trait may be generators that yield Effects. What they open closes when the story ends. Open services there and keep them on the engine: a verb that builds its own tests a different one.

For a library, the engine is its own services. `create` opens the real ones, each verb calls one thing from the public API, and a fake stands only where the package talks to the outside. The [backfill kit](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/src/test-support/migrationStory.ts) in `test-sql` is an example.

A failure prints each verb by its name and plain arguments: `mill.grinds(3)` is the line `grinds 3`. When that says too little, `story.tell("the timer fires")` from the second argument of `verbs` adds a line.

## The hooks that need a word

`storyKit` infers every type from the one definition. A story opens `around`, runs `create`, and then for each stage applies its traits and runs its `after` hook.

| Hook      | What it is for                                                                                                                                                                                                                          |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stages`  | The order in which traits are applied. Put a stage before the ones that need what it makes.                                                                                                                                             |
| `after`   | One hook per stage, for what follows from its traits, such as the start of an app once they have chosen its database. It also runs without a trait. The services of a returned `Context` are then there for later stages and the story. |
| `inspect` | What a failure shows of the engine, in logs that many people read. Leave secrets out.                                                                                                                                                   |
| `layer`   | Services that a test file opens once for all its stories. They run in real time and do not follow the story's clock.                                                                                                                    |
| `clock`   | Where the story's clock starts. Without it that is 1970.                                                                                                                                                                                |

## An app on its own database

Keep one application kit for the app, as the starter's [`app`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/application.ts) is, and give a screen or a feature its own kit on top of the same host. Its `...postgres` is [`appTestDatabase(app)`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#story-kits), which gives each story a copy of the migrated database and a clock in 2026. [test-sql](https://github.com/ShivaeDev/platform/blob/main/packages/test-sql/README.md) also has the faster way for a repository on one connection, and the one for a story that begins on an empty database.

## One host for the whole file

Starting a host and a database takes longer than most stories. When the stories only follow people who use the app, start both in the kit's `layer` and give each story people that no other story has:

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

`newPeople` is the app's own. It counts the stories, so that `alice` has the address `alice.1@app.test` in the first story and `alice.2@app.test` in the second, and it clears what everybody sees, such as a shared list. The [phone kit](https://github.com/ShivaeDev/platform/blob/main/packages/native/src/test-support/shell/story.ts) of `native` works this way. A story that moves the clock needs a host of its own.

## An engine that moves in steps

A simulation does nothing until somebody moves it. Its `run` hook says how, and a verb calls `story.runUntil`:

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

`failed` returns a sentence when the engine is broken for good, and the story fails with it even when the condition holds as well. `diagnose` says why a run that used up `maxSteps` has not got there.

## Answers in your own words

`answered(effect)` names a failure by its tag or its message. A kit whose domain has better words gives `captureOutcome(effect, renderers)` from `@shivaedev/test-story/server/captureOutcome.ts` its own. Both let a failed `expect` inside the effect fail the story, which an `Effect.exit` of your own would hide.

## Git in a temporary folder

**Inside a git hook, a plain `git` in a story works on the repository that the hook belongs to,** whatever its folder, and elsewhere it reads the developer's own configuration. Run each git command of a kit through `isolatedGit` from `@shivaedev/test-story/server/isolatedGit.ts`:

```ts
const run = yield* isolatedGit(repository, ["-c", "user.name=Story", "-c", "user.email=story@example.com", "commit", "--quiet", "--message", "Add the README"]);
if (run.exitCode !== 0) {
	return yield* Effect.die(new Error(`git commit failed: ${run.stderr}`));
}
```

It succeeds whatever the exit code is, so check it. A program under test that runs git itself needs the same: `isolatedGitCommand(["pnpm", "install"])` gives you the command line, and `isolatedGitEnvironment()` the variables.
