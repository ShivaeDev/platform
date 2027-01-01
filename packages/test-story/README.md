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

The [story-testing skill](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/SKILL.md) says which stories are worth writing and [what belongs in a kit](https://github.com/ShivaeDev/platform/blob/main/packages/skills/skills/story-testing/kits.md). This page shows how to write them.

## Write a story

Start with a kit that is there. An app made with [create-app](https://github.com/ShivaeDev/platform/tree/main/packages/create-app#readme) has two for its notes:

| The story is about                    | Kit                                                                                                                        | Name the file                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| What a person does and sees on a page | [`notesScreen`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/screen.ts) | `writingNotes.dom.spec.ts`, in the module's `client/` |
| What the server answers and stores    | [`app`](https://github.com/ShivaeDev/platform/blob/main/examples/starter/src/modules/notes/test-support/application.ts)    | `noteImport.spec.ts`, in the module's `server/`       |
| A screen of your own                  | [One you add](#start-a-kit-for-a-new-screen), in about twenty lines                                                        | As for a page                                         |

The page is still loading when a story begins, so its first line is often `yield* settle()`, which waits until the page has finished its own work. `sync()` waits until it also shows what others have changed. Each of these waits has to be written, because a verb such as `click` does not wait for its result.

Run one file with `pnpm vitest --watch writingNotes`, which repeats it after each save. **Without `TEST_DATABASE_URL` in `.env.local` the stories are skipped and the run is green all the same.** In a new checkout, `pnpm db:setup` makes the test database first.

## Add a verb or a readout

When the story needs a word that is missing, add it to `verbs` in the kit:

```ts
renamesNote: Effect.fn("NotesScreen.renamesNote")(function* (from: string, to: string) {
	yield* screen.click({ name: from, role: "link" });
	yield* screen.settle();
	yield* screen.enter({ label: "Title" }, to);
	yield* screen.click({ name: "Save note", role: "button" });
	yield* screen.settle();
}),
```

`screen` is the [screen driver](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md).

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
		yield* click({ name: "Back", role: "link" });
		yield* settle();

		expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: Counting words…"]);
	},
);
```

It starts with `sync()` because the page was already open when the trait wrote the note. The kit applies the traits in the order of its `stages`, whatever their order in the story.

## Start a kit for a new screen

This is a whole kit, for a page of books in an app. Everything from `#test-support/` is in the app already:

```ts
import { Effect } from "effect";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appScreen } from "#test-support/appScreen.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const booksScreen = storyKit({
	...postgres,
	create: () => appScreen({ account: { name: "alice" }, route: "/books" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "books screen",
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

Every story gets a fresh app with a database of its own, and alice is signed in without a form. `inspect` is what a failure shows of the page.

An engine that is no app, such as a simulation or a library, starts with [Story kits](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/story-kits.md).

## Check several things after one act

`outcomes` shows every wrong row in one failure. This story talks to the server without a page:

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

- `answered` turns a refusal into words, so that the story can name its reason.
- A row holds a value you already have, or a function that reads it when its turn comes, such as `() => text()`.
- **Objects match in part, at every depth,** so a field that must not be there needs a row of its own. Lists must match in length and order.
- For a limit, take `atMost(3)` or `lessThan(100)` from `@shivaedev/test-story/server/outcomeMatchers.ts`.

## When a story needs more

| Your story needs                                                | Read                                                                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Another way to find, read or wait for something on a page       | [Screens](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md)                                             |
| The same person on a second device, or two people at once       | [A second device or person](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#a-second-device-or-person) |
| Time that passes; the clock stands still until a verb moves it  | [Time and signals](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/time-and-signals.md)                           |
| An outside service, a request by hand, a connection that drops  | [HTTP](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md)                                                   |
| Log lines, spans or exported telemetry                          | [Traces and logs](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/traces-and-logs.md)                             |
| A job, an email, a phone, GitHub, Discord or a signed-in person | [test-kits](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme)                                                     |
| Several people at the same row, or old rows for a migration     | [test-sql](https://github.com/ShivaeDev/platform/tree/main/packages/test-sql#when-a-story-needs-more)                                      |
| A component of an app that still draws with React               | [React](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/react.md)                                                 |

## Install

An app made with create-app has it. Elsewhere:

```sh
pnpm add --save-dev @shivaedev/test-story @effect/platform-node @effect/vitest effect vitest
```

Stories on PostgreSQL also need `@effect/sql-pg`, and stories about a page `happy-dom`.
