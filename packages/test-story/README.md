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
pnpm db:setup                       # once in a new checkout: makes the test database
pnpm vitest --watch writingNotes    # runs again within a few seconds after each save
```

`pnpm test writingNotes` runs it as CI does, a failing story twice. Vitest checks no types, so run `pnpm ready` before you finish.

**Without `TEST_DATABASE_URL` in `.env.local` the stories are skipped, and a skipped story proves nothing.** The line `notes screen skipped: …` says so.

## Read a failure

This story expects the words to be counted before a worker has run:

```text
AssertionError: expected [ 'Buy oat milk: Counting words…' ] to strictly equal [ 'Buy oat milk: 3 words' ]

         wait for the screen's pending work
         enter a value in field labelled "New note"
         click button named "Add note"
         wait for the screen's pending work
✗        the test failed after the line above
         at src/modules/notes/client/writingNotes.dom.spec.ts:9:30

The notes screen when the test failed:
{"route":"/","fields":["Theme: system","New note: (empty)"],
"text":"…Add note\nAdded Buy oat milk\nSaved notes\nRefresh\nTitleWords\nBuy oat milkCounting words…"}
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

A trait changes the app before the story begins. Name a stage for it in the kit, such as `stages: ["notes"]`, and write the trait below the kit:

```ts
import { Function } from "effect";

export function hasNote(title: string) {
	return notesScreen.trait("notes", `alice has the note "${title}"`, ({ phone }) => phone("alice", Function.constVoid).create(title));
}
```

The first argument is the stage, the second the line that a failure shows, and the third gets what the kit's `create` returned. Here `phone` sends alice's requests to the server without a page.

```ts
notesScreen.it(
	"alice renames a note she had, and her list shows the new title",
	[hasNote("Buy milk")],
	function* ({ click, renamesNote, savedNotes, settle, sync }) {
		yield* sync();

		yield* renamesNote("Buy milk", "Buy oat milk");
		yield* click({ name: "Back to notes", role: "link" });
		yield* settle();

		expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: Counting words…"]);
	},
);
```

This story starts with `sync()` because the page was already open when the trait wrote the note. Traits may stand in any order; the kit applies them in the order of its stages. `kit.traits(...)` puts some that always go together under one name.

## Start a kit for a new screen

This is a whole kit, for a page of books in an app. Everything from `#test-support/` is in the app already:

```ts
import { DateTime, Effect } from "effect";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const booksScreen = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	create: () => appScreen({ account: { name: "alice" }, route: "/books" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	layer: postgres,
	name: "books screen",
	runIf: testDatabase,
	stages: [],
	verbs: (page, story) => {
		const screen = uiScreenVerbs(page, story.tell);
		return {
			...screen,
			addsBook: Effect.fn("BooksScreen.addsBook")(function* (title: string) {
				yield* screen.enter({ label: "New book" }, title);
				yield* screen.click({ name: "Add book", role: "button" });
				yield* screen.settle();
			}),
		};
	},
});
```

Every story gets a fresh app with a database of its own, and alice is signed in without a form. Only a spec may import a kit, because `it` exists as soon as the file is loaded.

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

| Your story needs                                                | Read                                                                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Another way to find, read or wait for something on a page       | [Screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md)                                             |
| The same person on a second device, or two people at once       | [A second device or person](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#a-second-device-or-person) |
| Time that passes; the clock stands still until a verb moves it  | [Time and signals](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md)                           |
| An outside service, a request by hand, a connection that drops  | [HTTP](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md)                                                   |
| Log lines or spans                                              | [Traces and logs](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md)                             |
| A job, an email, a phone, GitHub, Discord or a signed-in person | [test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme)                                                     |
| Several people at the same row, or old rows for a migration     | [test-sql](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#when-a-story-needs-more)                                      |

## Install

An app made with create-app has it. Elsewhere:

```sh
pnpm add --save-dev @shivaedev/test-story @effect/platform-node @effect/vitest effect vitest
```

Stories on PostgreSQL also need `@effect/sql-pg`, and stories about a page `happy-dom`. A page runs in happy-dom, which shows what a person can read and do, not how it looks.
