# @shivaedev/test-story

Tests that read like short stories and run the real thing. A story says what a person does and what they see, and behind it run your page, your server and a real PostgreSQL:

```ts
import { expect } from "vitest";
import { notesScreen } from "#modules/notes/test-support/screen.ts";

notesScreen.it("a note alice adds stands in her list at once", [], function* ({ addsNote, savedNotes, settle }) {
	yield* settle();

	yield* addsNote("Buy oat milk");

	expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: Counting words…"]);
});
```

`notesScreen` is a **story kit**. It starts the app, opens the page as alice and hands the story its words: `addsNote` is a **verb**, something a person does, and `savedNotes` is a **readout**, something they can see. The empty list is for the **traits**, which say what is already true when the story begins.

Which stories are worth writing is in the [story-testing skill](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md). This page is about how.

## Write a story

Start with the kit that is there. An app made with [create-app](https://github.com/ShivaeDev/platform/tree/main/packages/create-app#readme) has two for its notes, and each file beside them is a story to copy:

| The story is about                    | Kit                                                                                                                                                                        | Name the file                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| What a person does and sees on a page | [`notesScreen`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/screen.ts) in `src/modules/notes/test-support/screen.ts`   | `writingNotes.dom.spec.ts`, in the module's `client/` |
| What the server answers and stores    | [`app`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/application.ts) in `src/modules/notes/test-support/application.ts` | `noteImport.spec.ts`, in the module's `server/`       |
| A screen of your own                  | [One you add](#start-a-kit-for-a-new-screen), in about twenty lines                                                                                                        | As for a page                                         |

`yield*` every verb and readout that returns an Effect. The page's own readouts, such as `text()`, `value()` and `table()`, return their value at once and take none.

Two waits are enough for most pages. `settle()` waits until the page has finished what the person did, and `sync()` until it also shows what others have changed. A story never sleeps.

## Run it while you write

```sh
pnpm vitest --watch writingNotes
```

It stays open and runs the story again within a few seconds after each save. `pnpm test writingNotes` runs it once, as CI does. Vitest does not check types, so run `pnpm typecheck` before you finish.

In a new checkout, run `pnpm db:setup` once; it makes the database that `TEST_DATABASE_URL` in `.env.local` names. **Without that variable the stories are skipped, and a skipped story proves nothing;** the line `notes screen skipped: …` says what to set.

## Read a failure

This story expects the words to be counted before a worker has run:

```text
AssertionError: expected [ 'Buy oat milk: Counting words…' ] to strictly equal [ 'Buy oat milk: 3 words' ]

         wait for the screen's pending work
         the screen has no pending work
         enter a value in field labelled "New note"
         click button named "Add note"
         wait for the screen's pending work
         the screen has no pending work
✗        the test failed after the line above
         at src/modules/notes/client/writingNotes.dom.spec.ts:9:30

The notes screen when the test failed:
{"route":"/",
"text":"… Added Buy oat milk Saved notes … Buy oat milk Counting words…"}
```

Read it from the top: what was expected, what happened until then with a `✗` where it stopped, and what was on the page. A trait has a line of its own that starts with `given`.

## Add a verb or a readout

A story never clicks through a form line by line or asks the database itself. When a word is missing, add it to `verbs` in the kit, and the next story has it too:

```ts
renamesNote: Effect.fn("NotesScreen.renamesNote")(function* (from: string, to: string) {
	yield* screen.click({ name: from, role: "link" });
	yield* screen.settle();
	yield* screen.enter({ label: "Title" }, to);
	yield* screen.click({ name: "Save note", role: "button" });
	yield* screen.settle();
}),
```

`screen` is the [screen driver](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md). It finds a field by its label and everything else by its role and name, and it writes what it does into the failure above. A verb that works without the driver writes its own line: `story.tell("the worker counts the words")`.

A verb fails when it cannot act, and a readout only reports: `expect` belongs in the story.

## Say what is already true

A trait changes the app before the story begins. Its first argument is one of the kit's `stages`, the second is the line that a failure shows:

```ts
export function hasNote(title: string) {
	return notesScreen.trait("notes", `alice has the note "${title}"`, ({ client }) => client["notes.create"]({ title }));
}
```

```ts
notesScreen.it("alice finds the note she wrote yesterday", [hasNote("Buy milk")], function* ({ sync, table }) {
	yield* sync();

	expect(table("Saved notes")).toContainEqual(["Buy milk", "Counting words…"]);
});
```

Traits may stand in any order; the kit applies them stage by stage. `kit.traits(...)` puts some that always go together under one name.

## Start a kit for a new screen

This is a whole kit for a page of an app. Everything from `#test-support/` is in the app already:

```ts
import { DateTime, Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const notesScreen = storyKit({
	name: "notes screen",
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	layer: postgres,
	runIf: testDatabase,
	stages: ["notes"],
	*create() {
		const page = yield* appScreen({ account: { name: "alice" }, route: "/" });
		return { client: yield* makeClient({ notes: Notes }, { protocol: page.visitor.protocol }).client, page };
	},
	inspect: ({ page }) => ({ route: page.history.location.pathname, text: page.view.container.textContent }),
	verbs: ({ page }, story) => {
		const screen = uiScreenVerbs(page, story.tell);
		return {
			...screen,
			addsNote: Effect.fn("NotesScreen.addsNote")(function* (title: string) {
				yield* screen.enter({ label: "New note" }, title);
				yield* screen.click({ name: "Add note", role: "button" });
				yield* screen.settle();
			}),
		};
	},
});
```

Change the name, the route, the module and the verbs. Every story gets a fresh app with a database of its own, and `create` signs alice in without a form. Only a spec may import a kit, because `it` exists as soon as the file is loaded.

An engine that is no app, such as a simulation or a library, and every other hook of `storyKit` are in [Story kits](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md).

## Check several things after one act

`outcomes` shows every wrong row in one failure, where a list of `expect` calls stops at the first. This story talks to the server without a page:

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

- `answered` turns a refusal into words, so that the story can name the reason.
- A row holds a value you already have, or a function that reads it when its turn comes, such as `() => text()`.
- Objects match in part, at every depth. Lists must match in length and order.
- For a limit instead of a value, take `atMost(3)` or `lessThan(100)` from `@shivaedev/test-story/server/outcomeMatchers.ts`.

## When a story needs more

| Your story needs                                                              | Read                                                                                                             |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Another way to find, read or wait for something on a page, or a second device | [Screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md)                   |
| Time that passes; the clock stands still until a verb moves it                | [Time and signals](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md) |
| An outside service, a request by hand, a connection that drops                | [HTTP](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md)                         |
| Log lines or spans                                                            | [Traces and logs](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md)   |
| A job, an email, a phone, GitHub, Discord or a signed-in person               | [test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme)                           |
| Several people at the same row, or old rows for a migration                   | [test-sql](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#when-a-story-needs-more)            |

## Install

An app made with create-app has it. Elsewhere:

```sh
pnpm add --save-dev @shivaedev/test-story @effect/platform-node @effect/vitest effect vitest
```

Stories on PostgreSQL also need `@effect/sql-pg`, and stories about a page `happy-dom`. A page runs in happy-dom, which shows what a person can read and do, not how it looks.
