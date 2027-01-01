# @shivaedev/contract

You write what the server does for a screen, once, as an ordinary function. The browser gets a typed client for it, with every way it can fail, and a list on screen updates by itself when somebody changes it.

```ts
import { Effect } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { notesWire } from "#generated/modules/notes/Notes.ts";
import { NoteEdit } from "#modules/notes/model.ts";
import { ownedNote } from "#modules/notes/server/owned.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

const List = query("list", {
	*run() {
		const repository = yield* NotesRepository;
		const { id: userId } = yield* SessionUser;
		return yield* repository.findMany({ select: ["id", "title", "version"], where: { userId } });
	},
});

const Rename = command("rename", {
	payload: NoteEdit,
	*run(input) {
		const repository = yield* NotesRepository;
		return yield* ownedNote(input.id).pipe(
			Effect.flatMap((note) => repository.update({ ...note, ...input })),
			Effect.map(({ id, title }) => ({ id, title })),
			transact(),
		);
	},
});

export const Notes = defineModule({
	middleware: AuthenticatedUser,
	name: "notes",
	operations: [List, Rename],
	wire: notesWire,
});
```

This is the whole server side of a list of notes and a rename. You write no type for what `list` returns, no list of the errors that `rename` can give, and no line that says which screens to refresh.

An app keeps each operation in a file of its own under the module's `server/`, and the module is served because its file exports it. `notesWire` comes from a file that the dev server, `pnpm lint` and `pnpm generate` write from the types of `run`. Browser code imports `Notes` from `#generated/modules/notes/Notes.ts` too, never from the module itself. [Pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) shows the page that uses it.

## Write a query

`payload` says what the browser sends, and `run` returns what the browser gets:

```ts
export const Get = query("get", {
	payload: NoteId,
	*run({ id }) {
		const { title, version } = yield* ownedNote(id);
		return { id, title, version };
	},
});
```

`run` is an Effect without the `Effect.gen` around it: `yield*` your services, and let them fail.

- **Anybody who is signed in may call it,** unless you [say otherwise](#decide-who-may-read). That does not make a row theirs, so filter by their id, as `List` does.
- Return the fields that the screen needs, not the whole row. [The build guide](https://github.com/ShivaeDev/platform/tree/main/packages/build#what-run-may-return) has the types that can travel.

## Write a command

A command changes something. It looks the same, and three things are different:

**You decide who may do it.** Only queries have a read policy. A command checks in `run`: `ownedNote` finds only the person's own notes, and [`requirePermission`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) asks for a permission. In a module with `middleware: MaybeAuthenticated`, a command also runs for somebody who is not signed in.

**Several writes belong together.** Put them into one Effect and end it with [`transact()`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-several-things-together). Then either all of it is saved or nothing.

**Somebody else may have changed the record.** When the repository has a [`versionColumn`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#stop-two-people-from-overwriting-each-other), take the version that the screen showed in the payload, as `NoteEdit` does. A save on an old version then changes nothing, and the person reads "This was changed or deleted since you loaded it. Refresh and try again." To answer something else, catch `OptimisticConcurrencyError` in `run`.

An operation can use another one with `yield* Create.run({ title })`. It runs in the same request, as the same person, and **without the other's read policy**.

## Say no

Fail with a shared error, and write its message for the person who reads it: `yield* new NotFound({ message: "Note not found" })`. [The errors guide](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure) says which one to choose.

Do not catch an outage, and do not turn it into a defect with `Effect.orDie`. Let it fail as it is, and the person gets your app's text for an outage, and a query tries again by itself. Anything that no browser should know reaches them as "Something went wrong", and you find the cause in the report.

To show a message beside an input, declare the error in the module's `model.ts` from the fields of the form, and fail with it in `run`:

```ts
import { Schema } from "effect";
import { fieldRejection } from "@shivaedev/contract/rejection.ts";

export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", fieldRejection(NoteFields)) {}
```

```ts
return yield* new TitleTaken({ field: "title", message: "You have a note with this title" });
```

An [error with a class of its own](https://github.com/ShivaeDev/platform/tree/main/packages/errors#your-own-failure) lets the screen show a button or another page. Export it from a file that the operation imports, not from the operation's own file, which the browser cannot load.

## Decide who may read

`readPolicy` gets the payload and who is asking, and returns whether that is allowed. This query is for everybody, and [`anyone`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#say-whose-rows-you-mean) says that it shows the notes of all people:

```ts
import { anyone } from "@shivaedev/sql/anyone.ts";

export const Published = query("published", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		return yield* (yield* NotesRepository).findMany({ select: ["id", "title"], where: { published: true, userId: anyone } });
	},
});
```

Put it into a module of its own with `middleware: MaybeAuthenticated` from `@shivaedev/identity/middleware.ts`, such as `src/modules/notes/PublicNotes.ts`. `AuthenticatedUser` would refuse a visitor before the policy is asked.

For people with a permission, such as an admin's list of all notes, write `readPolicy: permissionReadPolicy(ManageNotes.any)`, from `@shivaedev/identity/server/permissionReadPolicy.ts`.

A `false` tells the person that there is something to see. To hide even that, answer `NotFound` for a note that is missing and for one that is not theirs, as `ownedNote` does.

The policy is asked again before every update of an open list. A person who loses access keeps what is on the screen **until the next change of that data**, also one whose session has ended. A refusal then takes it away. `NotFound` leaves it there and says that the thing is gone, so refuse with `false` or `Forbidden` when somebody must no longer see it.

## What makes a list update

In most queries, nothing you write. A repository remembers what `run` read, and announces what a command wrote. Give the column that the list filters by a [`bucket`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself) in the model. Without it, the list runs again for every note that anybody writes. When a list stays old, [live updates](https://github.com/ShivaeDev/platform/blob/main/packages/contract/docs/live-updates.md) says where to look.

### A query with SQL of its own

**A query that reads only with SQL of its own never updates**, because nobody knows what it read. Mark the value that it filters by with a key of the collection from `model.ts`:

```ts
return yield* readSql(Length)`select id, length(title) as length from notes where user_id = ${notes.bucket.userId(userId)}`;
```

When no parameter fits, for example in a count over a whole table, name what the query reads: `reads: () => [notes.list]`. **`reads` replaces what the repositories remembered,** so name everything or leave it out. `reads: () => []` says that a query never updates.

### A command with SQL of its own

A command whose writes go through repositories announces them already. An `invalidates` beside that adds nothing, or makes lists run again that did not change. You need it for a write that no repository sees:

- **SQL of your own.** Announce it beside the write with [`invalidateOnCommit`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see), so that a job which does the same write announces it too.
- **A store that is not PostgreSQL.** Name on the command what changed: `invalidates: ({ id }) => [notes.item(id)]`. When you know the row only after the work, use `invalidateOnCommit` in `run` here too.

## Act for somebody else

A coach writes in a client's diary. The person who asks is one account, and the data belongs to another. Set `subject` on the module, from `@shivaedev/identity/subject.ts`: `selfSubject` is always the person's own data, and `delegatedSubject(…)` another account's when your own rule allows it. `run` then takes the account from `Subject`, and no payload carries an owner:

```ts
const { id } = yield* Subject;
```

The server checks the rule before `run`, and again before every update of an open list. [Acting for another person](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/acting-for-others.md) shows how to write that rule and how a screen says whose data it means.

## Call it from a script

A script or another server makes a client of its own, from the generated file:

```ts
import { NodeWS } from "@effect/platform-node";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

const client = makeClient(
	{ notes: Notes },
	{ headers: { cookie }, url: "wss://notes.example.com/rpc", webSocketConstructor: NodeWS.layerWebSocketConstructor },
);
const notes = client.api.notes.list.run().pipe(Effect.provide(client));
```

On a screen, a command finishes when the server has saved, and lists follow a moment later. Wrap it in `untilReflected` from `@shivaedev/contract/commandSignal.ts` to wait for them too.

## Test it

Test an operation through the app, as a person uses it: [write a story](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#write-a-story). For a screen without a host, [contract's kit](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md) serves a module inside the test's process.

## Install

An app from create-app has it. Otherwise run `pnpm add @shivaedev/contract effect`, and [set up `@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#set-up-an-application), which writes the generated files.
