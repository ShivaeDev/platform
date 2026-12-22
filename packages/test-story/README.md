# @shivaedev/test-story

Tests that read like short English stories and run the real engine. A human sees at a glance what is tested, and an agent writes fewer lines to test more of the stack.

## Why you want this

When agents write most of the code, test files grow into hundreds of lines nobody reads. Each test rebuilds its setup by hand, mocks whatever was too much work to build, and hides what it actually checks. A story holds only what is specific to it:

```ts
bakery.it("steps the bakery one minute at a time until the dough runs out", [ovenIsLit(), hasDough(3)], function* ({ oven }) {
	expect(oven.minutes()).toBe(0);

	yield* oven.bakesEverything();

	expect(oven.minutes()).toBe(3);
});
```

That is a whole test. The bakery behind it is the real one, so the story also checks the parts its author never thought to mock. When a story fails, it prints itself, marks where it stopped and shows the engine at that moment.

## The words this package uses

- The **engine** is the real thing that a test drives, such as an app on its database, a screen or a simulation. Every story starts a fresh one.
- A **story kit** knows how to start one kind of engine. It lives in the app's or package's `test-support/`, and its `it` declares the stories.
- A **trait** is a given, such as `signedIn("alice")`.
- A **verb** does one thing that a person or a caller does, such as `addsNote("Buy milk")`.
- A **readout** returns what can be seen afterwards, such as `savedNotes()`. It lives beside the verbs.

Most stories need no new kit. Look in `test-support/` for one whose engine can run your story, write the spec with what it has, and add the trait, verb or readout that is missing. Take a page's kit when the story is about what a person sees or does there, and the app's HTTP kit otherwise.

This page explains the API. What deserves a story, and what makes one convincing, is in the [story-testing skill](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md); read it before you write one.

## Write a story

A spec is named after what it is about: `noteImport.spec.ts`, or `writingNotes.dom.spec.ts` when its kit renders a page. `kit.it(name, traits, body, options?)` declares one Vitest test. This one is from the starter app, whose kit runs the real host on PostgreSQL:

```ts
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, signedIn, sourceNoteMissing } from "#modules/notes/test-support/application.ts";

app.it(
	"when the source API has no such note, alice is told so and no note is saved",
	[signedIn("alice"), sourceNoteMissing()],
	function* ({ notesOf }) {
		const refused = yield* answered(notesOf("alice").import(7));

		yield* outcomes([
			["alice's import", refused, "failed with not found"],
			["alice's notes", () => notesOf("alice").list(), []],
		]);
	},
);
```

- **The traits** may stand in any order. The kit applies them in its own.
- **The body** receives the kit's verbs and readouts. Write a generator and `yield*` each one that returns an Effect. Most do; a few, such as a screen's `text()`, return their value at once. A body that yields nothing can be a plain function.
- **The options** are Vitest's own, or a number of milliseconds as the timeout. `clock` starts the story at a chosen instant. `it.only`, `it.skip` and `it.fails` work as in Vitest, and `it.runIf(requirement)` skips a story whose requirement is not met.

For one result, use a plain `expect`. For several results of one act, use `outcomes`. Each row is a label, what was seen and what you expect. What was seen is a value you already hold, such as `refused`, or a function that reads it, such as `() => notesOf("alice").list()` or `() => text()`. The rows run in the order you wrote them, and one diff shows every row that is wrong. Objects match partially at every depth, while arrays must have the same length and order, and `{}` matches only an empty object.

When the exact number does not matter, expect a limit instead:

```ts
import { atMost, lessThan } from "@shivaedev/test-story/server/outcomeMatchers.ts";

yield* outcomes([
	["bob's account", () => details("bob"), { account: { sessions: atMost(0) } }],
	["request time", () => elapsed(), lessThan(100)],
]);
```

A refusal is a result too. `answered(effect)` turns a typed failure into words such as `"failed with not found"` and leaves a success as it is, so the story can name the reason.

## Add what the kit lacks

A spec never builds state or calls the engine by hand. Give the kit a trait or a verb in the words of the domain, and every later story can use it.

A trait names its stage, tells one line and changes the engine:

```ts
export function sourceNoteMissing() {
	return app.trait("source", "the source API answers Not Found with a body that looks like a note", function* ({ sourceApi }) {
		yield* sourceApi.scriptFault("post", {
			kind: "status",
			reply: { body: { title: "This error body must not become a note" }, status: HttpStatus.fromLiteral("NotFound") },
		});
	});
}
```

The first argument is the trait's stage, one of the names in the kit's `stages`. The kit applies its traits stage by stage, in that order. A trait that throws or fails stops the story before its body, so throw when the given cannot be true. `kit.traits(...)` puts traits that always go together under one name.

Verbs and readouts are what the kit's `verbs(engine, story)` returns. This verb and this readout are from the starter's screen kit:

```ts
addsNote: Effect.fn("NotesScreen.addsNote")(function* (title: string) {
	yield* screen.enter({ label: "New note" }, title);
	yield* screen.click({ name: "Add note", role: "button" });
	yield* screen.settle();
}),
savedNotes: () =>
	Effect.sync(() =>
		[...laptop.view.container.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent).join(": ")),
	),
```

### The verb shape every kit follows

A verb performs one action on the real engine and tells what it did with `story.tell("alice adds the note")`, so that a failed story shows it. The helpers in this package, such as the screen driver above, tell their own lines. A readout says what happened and does not judge it: only the spec holds expected values and calls `expect`.

- **One verb, one action.** The spec shows the order of the actions. A verb that runs a whole scenario hides the story.
- **A verb fails when it cannot act.** `button?.click()` does nothing when the button is gone, and the story passes for the wrong reason.
- **The kit starts neutral.** A signed-in person or a lit oven is a trait, not something the kit does in silence. A kit in which every story needs the same person may sign them in, and its name or its verbs then say who it is. A story may also use a verb to reach its start, such as `addsNote` before it opens that note.
- **The engine is started once.** Open services in `create` or in a trait and keep them on the engine. A verb that builds its own service tests a different instance.

The skill's [page about kits](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/kits.md) says what goes where and which helper does which job.

## Start a new kit

Write one only for an engine that no kit runs yet. This is a whole kit with one trait:

```ts
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const mill = storyKit({
	create: () => ({ sacks: 0, sails: "furled" }),
	inspect: (state) => state,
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

`create` starts the engine and `inspect` picks what a failure shows of it. Both of them, and a trait, may also be a generator that yields Effects; what `create` or a trait opens closes when the story ends. [Story kits](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md) explains every hook, an app kit on its own database, and how to join two kits.

## Time and waiting

A story's clock stands still. Nothing expires, no timer fires and two records written in a row have the same time until a verb moves the clock, so a verb such as `aDayPasses()` names the time that passes.

A story never sleeps to wait for something. The kit waits for the engine to say that it is done: `settle()` on a screen, `until` on a stream, or a response. A deadline in real time ends a wait that would never finish, with a message that names what did not come.

## Run a story

```sh
TEST_DATABASE_URL=postgres://… pnpm run test noteImport
```

The variable is the one that the kit names when it skips. A skipped story proves nothing. Run the type check as well, because Vitest does not check types.

## When a story fails

This package's own bakery has a story that expects 2 loaves from one ball of dough. It fails with:

```text
loaves: expected 1 to be 2 // Object.is equality

╭─ test-story: how to read the story below
│ "given" lines are the test's traits, the other lines were told by verbs and engine steps as they ran, and ✗ marks
│ where the test stopped. The traits, verbs and steps live in the bakery story kit that this test imports.
╰─

  given  the oven is lit
  given  the baker has 1 balls of dough
         1m a loaf comes out of the oven
✗        the test failed after the line above
         at src/test-support/failingStories.ts:12:34

The bakery when the test failed:
{"bowls":1,"capacity":3,"dough":0,"flour":0,"loaves":1,"minute":1,"orders":[],"ovenLit":true,"overfired":false,
"smoking":false,"starter":false}

Rerun: vitest run 'src/test-support/failingStories.ts' -t 'Bakery Story: marks where an assertion stopped the story'
```

Read it from the top: what went wrong, what happened until then, and what the engine looked like. When a trait refused, the `✗` stands beside that trait. The test's name starts with its kit's name, so `-t "Bakery Story: "` runs every story of one kit.

## Where to read more

| Your story or kit needs                                                                    | Read                                                                                                             |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| A new engine, an app on its own database, two kits in one story, git in a temporary folder | [Story kits](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md)             |
| A date, a timer, an exact random wait, a signal from a worker                              | [Time and signals](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md) |
| An outside service, a visitor over HTTP, a proxy, a socket that drops                      | [HTTP](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md)                         |
| A page: clicking, typing, reading it, waiting for it, signing in                           | [Screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md)                   |
| Spans, log lines, exported telemetry                                                       | [Traces and logs](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md)   |

## Install and limits

```sh
pnpm add --save-dev @shivaedev/test-story @effect/platform-node @effect/vitest effect vitest
```

It brings [`@shivaedev/test`](https://github.com/ShivaeDev/platform/tree/main/packages/test#readme) and [`@shivaedev/test-sql`](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#readme), which an application on `@shivaedev/platform` imports by their own names. A library that imports them declares them itself. Stories on PostgreSQL also need `@effect/sql-pg`, and stories about a page need `happy-dom`.

- Every module is imported by its own `.ts` path. There is no index.
- A kit creates its `it` as soon as it is loaded, so only test files may import it.
- A page runs in happy-dom. It proves what a person can read and do, not how the page looks.
