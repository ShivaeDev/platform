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

This is the whole server side of a list of notes and a rename. When she renames a note on her laptop, the list on her phone shows the new title. You write no type for what `list` returns, no list of the errors that `rename` can give, and no line that says which screens to refresh.

An app from create-app has this module, so you start with [a query](#write-a-query) of your own. [Pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) shows the page that uses it, and the [React guide](https://github.com/ShivaeDev/platform/tree/main/packages/react#show-data) does for an app in React. The examples below continue this one.

## Write a query

A query reads. Its `payload` says what the browser sends, and `run` returns what the browser gets:

```ts
import { query } from "@shivaedev/contract/operation.ts";
import { NoteId } from "#modules/notes/model.ts";
import { ownedNote } from "#modules/notes/server/owned.ts";

export const Get = query("get", {
	payload: NoteId,
	*run({ id }) {
		const { title, version } = yield* ownedNote(id);
		return { id, title, version };
	},
});
```

`NoteId` is `Schema.Struct({ id: Schema.Number })`. A payload that does not match never reaches `run`. A query without input leaves `payload` out.

`run` is an Effect without the `Effect.gen` around it: `yield*` your services, and let them fail.

- **Who may call it:** anybody who is signed in, unless you [say otherwise](#decide-who-may-read). That does not make a row hers. Filter by her id, as `List` does.
- **What it may return:** most plain data. The build guide has [the list](https://github.com/ShivaeDev/platform/tree/main/packages/build#what-run-may-return). Return the fields that the screen needs, not the whole row.

## Write a command

A command changes something. It looks the same, and three things are different:

**Several writes belong together.** Put them into one Effect and end it with `transact()` from `@shivaedev/sql/transact.ts`. Then either all of it is saved or nothing:

```ts
export const Share = command("share", {
	payload: { id: Schema.Number, withUser: Schema.String },
	*run({ id, withUser }) {
		const note = yield* ownedNote(id);
		return yield* Effect.gen(function* () {
			yield* (yield* SharesRepository).insert({ noteId: note.id, userId: withUser });
			yield* (yield* NotesRepository).update({ ...note, shared: true });
		}).pipe(transact());
	},
});
```

**You decide who may do it.** Only queries have a read policy. A command checks in `run`: `ownedNote` finds only her own notes, and [`requirePermission`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#let-only-some-people-do-something) asks for a permission. With `middleware: MaybeAuthenticated`, a command also runs for somebody who is not signed in.

**Somebody else may have changed the record.** When the repository has a `versionColumn`, send the version back that the screen showed. A save on an old version then changes nothing, and she reads "This was changed or deleted since you loaded it. Refresh and try again." You write no code for that. To answer something else, catch `OptimisticConcurrencyError` in `run`.

An operation can use another one. It runs in the same request, as the same person:

```ts
export const Import = command("import", {
	payload: NoteId,
	*run({ id }) {
		const source = yield* NoteSource;
		return yield* Create.run({ title: yield* source.title(id) });
	},
});
```

## Say no

Fail with a shared error, and write its message for the person who reads it:

```ts
return yield* new NotFound({ message: "Note not found" });
```

`NotFound`, `Conflict`, `BadRequest`, `Forbidden` and the others come from `@shivaedev/errors/taxonomy.ts`. The errors guide says [which one to choose](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure).

What she sees, on a screen made with React's hooks:

| What happens in `run`                            | What she sees                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| fails with a shared error                        | your message                                                        |
| fails with an error that names a field           | your message beside that input                                      |
| saves on an old version                          | "This was changed or deleted since you loaded it. …"                |
| the database or another service is away          | your app's text for an outage; a query tries again by itself        |
| fails with something that no browser should know | your app's "Something went wrong"; you find the cause in the report |
| throws, or has a bug                             | the same                                                            |

So do not catch an outage and do not turn it into a defect with `Effect.orDie`. Let it fail as it is, and she gets the right text. You choose both texts with [`wording`](https://github.com/ShivaeDev/platform/tree/main/packages/server#find-out-what-went-wrong).

### Beside an input

Declare the error in the module's `model.ts`, from the fields of the form:

```ts
import { Schema } from "effect";
import { fieldRejection } from "@shivaedev/contract/rejection.ts";

export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", fieldRejection(NoteFields)) {}
```

Then fail with it in `run`:

```ts
return yield* new TitleTaken({ field: "title", message: "You have a note with this title" });
```

`field` can only be a field of `NoteFields`; a wrong name does not compile. A button that runs the command shows the same words in the corner of the page.

### When the screen has to do something special

An error with a class of its own lets the screen show a button or another page. [The errors guide](https://github.com/ShivaeDev/platform/tree/main/packages/errors#your-own-failure) shows how to declare it, and [React's](https://github.com/ShivaeDev/platform/tree/main/packages/react#an-error-of-your-own) what the screen does with it. Export the class from a file that the operation imports, not from the operation's own file, which the browser cannot load.

## Put them in a module

`defineModule` lists the operations. An app keeps one operation in each file:

```text
src/modules/notes/
	Notes.ts                  defineModule
	model.ts                  payloads and errors, for both sides
	server/List.ts            one operation
	server/Rename.ts
	server/registration.ts    its services and its migrations
src/generated/modules/notes/Notes.ts
```

- `middleware: AuthenticatedUser` gives `run` the `SessionUser` and answers `Unauthorized` to everybody who is not signed in.
- `wire` comes from the generated file. It holds the schemas that travel between server and browser, written from the types of `run`. **Never edit it, and never write it by hand.**
- Export the module and it is served. [Its registration](https://github.com/ShivaeDev/platform/tree/main/packages/build#the-servers-module-list) gives it its services; when one is missing, the server does not compile.

The dev server and `pnpm lint` write the generated file. After you change an operation, the compiler can say that it is stale:

| The error says                                  | Do                                                                                                                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "the generated file is stale"                   | `pnpm generate`                                                                                                                                                         |
| `run` returns something with no exact wire form | return a plain object; the message names the type and [the build guide](https://github.com/ShivaeDev/platform/tree/main/packages/build#what-run-may-return) the way out |
| a browser file imports server code              | import `Notes` from `#generated/modules/notes/Notes.ts`, never from `#modules/notes/Notes.ts`                                                                           |

## Decide who may read

A query answers anybody who is signed in. `readPolicy` changes that. It gets the payload and who is asking, and returns whether that is allowed.

A query that everybody may read. [`anyone`](https://github.com/ShivaeDev/platform/blob/main/packages/sql/README.md#say-whose-rows-you-mean) says that it shows the notes of all people:

```ts
import { anyone } from "@shivaedev/sql/anyone.ts";

export const Published = query("published", {
	readPolicy: () => Effect.succeed(true),
	*run() {
		return yield* (yield* NotesRepository).findMany({ select: ["id", "title"], where: { published: true, userId: anyone } });
	},
});
```

Such a query goes into a module with `middleware: MaybeAuthenticated` from `@shivaedev/identity/middleware.ts` instead of `AuthenticatedUser`, which would refuse her before the policy is asked. Give the public pages of your notes a module of their own in the same folder, such as `src/modules/notes/PublicNotes.ts`, and a second export in `server/registration.ts`: `export const publicNotesRegistration = { module: PublicNotes } satisfies AppModule;`.

A page for people with a permission, such as an admin's list of all notes:

```ts
import { permission } from "@shivaedev/access/permission.ts";
import { permissionReadPolicy } from "@shivaedev/identity/server/permissionReadPolicy.ts";

const ManageNotes = permission("notes.manage");

export const All = query("all", {
	readPolicy: permissionReadPolicy(ManageNotes.any),
	*run() {
		return yield* (yield* NotesRepository).findMany({ select: ["id", "title"], where: { userId: anyone } });
	},
});
```

A `false` answers `QueryReadDenied`, which tells her that there is something to see. To hide even that, answer `NotFound` for a note that is missing and for one that is not hers, as `ownedNote` does. On a page that is open already, `NotFound` leaves what she has read and says that it is gone, while a refusal takes it away.

The policy is asked again before every update of an open list. A person who loses access keeps what is on her screen **until the next change of that data**. Then it disappears. Ending her session works the same way.

## What makes a list update

In most queries, nothing you write. A repository remembers what `run` read, and announces what a command wrote. `List` reads the notes of one person, so it runs again when a note of hers changes and stays quiet for everybody else's. For that, the column needs [`bucket`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#let-a-list-refresh-by-itself) in the model. Without it, the list still updates, but it runs again for every note that anybody writes.

What happens to her list:

- **Somebody else changes a note in it.** The server runs the query again and sends the new list. Nothing is sent when the result is the same.
- **Ten changes come at once.** The server runs it once or twice, not ten times.
- **A command fails, or its transaction rolls back.** Nothing happens.
- **She loses the connection.** The list stays, and is current again when she is back.

[Live updates](https://github.com/ShivaeDev/platform/blob/main/packages/contract/docs/live-updates.md) has the details.

### A query with SQL of its own

**A query that reads only with SQL of its own never updates**, because nobody knows what it read. Mark the value that it filters by:

```ts
import { Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";

const Length = Schema.Struct({ id: Schema.Number, length: Schema.Number });

export const Lengths = query("lengths", {
	*run() {
		const { id: userId } = yield* SessionUser;
		return yield* readSql(Length)`select id, length(title) as length from notes where user_id = ${notes.bucket.userId(userId)}`;
	},
});
```

`notes` is the collection from `model.ts`. `readSql` checks each row against the schema you give it. When no parameter fits, for example in a count over a whole table, name what the query reads:

```ts
reads: () => [notes.list],
```

`reads` replaces what the repositories remembered, so name everything or leave it out. `reads: () => []` says that a query never updates.

### A command with SQL of its own

**Ask first whether you need to announce anything.** A command whose writes go through repositories announces them already, for every row it touched. An `invalidates` beside that adds nothing, or makes lists run again that did not change.

You need it for a write that no repository sees:

- **SQL of your own.** Announce it beside the write with [`invalidateOnCommit`](https://github.com/ShivaeDev/platform/tree/main/packages/changes#announce-a-write-that-a-repository-does-not-see), so that a job which does the same write announces it too.
- **A store that is not PostgreSQL.** Name what changed on the command:

```ts
export const Upload = command("upload", {
	invalidates: ({ id }) => [notes.item(id)],
	payload: NoteId,
	*run({ id }) {
		yield* (yield* Pictures).store(id);
	},
});
```

`invalidates` sees only the payload and who is asking. When you know the row only after the work, announce it in `run` with `invalidateOnCommit`, for this kind of store too.

## Act for somebody else

A coach writes in a client's diary; an admin changes somebody's settings. The person who asks is one account, and the data belongs to another. Set `subject` on the module to say who may do that. Each of these comes from `@shivaedev/identity/subject.ts`:

| `subject`             | Whose data                                                              |
| --------------------- | ----------------------------------------------------------------------- |
| `selfSubject`         | always her own                                                          |
| `delegatedSubject(…)` | another account's, when your own rule allows it, such as "is her coach" |

`run` then takes the account from `Subject`, and no payload carries an owner:

```ts
import { Subject } from "@shivaedev/identity/subject.ts";

const { id } = yield* Subject;
```

The server checks the rule before `run`, and again before every update of an open list. [Acting for another person](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/acting-for-others.md) shows how to write that rule.

In the browser, a screen opens the other account with [`ActingFor`](https://github.com/ShivaeDev/platform/tree/main/packages/react#work-in-somebody-elses-data). Outside a component, such as in the `queryRoute` that loads such a page, bind the client yourself:

```ts
import { forSubject } from "@shivaedev/contract/forSubject.ts";

const diaryQuery = queryRoute(({ params }: { params: { clientId: string } }) => forSubject(diary, params.clientId).entries.query());
```

Without either, a call is about her own account.

## Call it outside React

React's [`clientApp`](https://github.com/ShivaeDev/platform/tree/main/packages/react#start-the-app) makes the client for an app. A script or another server makes its own, from the generated file:

```ts
import { NodeWS } from "@effect/platform-node";
import { Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

const client = makeClient(
	{ notes: Notes },
	{ headers: { cookie }, url: "wss://notes.example.com/rpc", webSocketConstructor: NodeWS.layerWebSocketConstructor },
);
const titles = client.api.notes.list.run().pipe(
	Effect.map((notes) => notes.map((note) => note.title)),
	Effect.provide(client),
);
```

`run` asks once. `query` is the live version, for a screen.

A command finishes when the server has saved. Lists on screen follow a moment later; wrap the command in `untilReflected` from `@shivaedev/contract/commandSignal.ts` to wait for them too.

## Test it

Test an operation through the app, as a person uses it: [write a story](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#write-a-story). [Contract's kit](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/contract.md) serves a module to a screen inside the test's process. A screen driver knows when the screen is done from `activity: activityScreenSignal(clientActivity(client))`; both come from `@shivaedev/contract/clientActivity.ts`.

## Install

An app from create-app has it. Otherwise:

```sh
pnpm add @shivaedev/contract effect
```

Import each part by its path, as above; the package has no root import. It needs Node 24 or newer, and [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#set-up-an-application) writes the generated files.
