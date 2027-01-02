# @shivaedev/react

Screens that keep what a person sees and types. A list stays on screen while it reads again, a save does not erase what she typed meanwhile, and a failure tells her what to do, without code for it in every screen.

```tsx
import { useId } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

export function NotesScreen() {
	const client = useClient(Notes);
	const id = useId();
	const notes = useQuery(client.list.query());
	const create = useCreate(client.create, { initialValues: { title: "" } });
	const title = useField(create.form, "title");
	return (
		<main>
			<form method="post" onSubmit={create.save}>
				<label htmlFor={id}>New note</label>
				<input id={id} onChange={(event) => title.onChange(event.target.value)} value={title.value} />
				<p role="alert">{title.error}</p>
				<button disabled={create.saving} type="submit">
					Add
				</button>
			</form>
			<QueryView
				content={(rows) => (
					<ul>
						{rows.map((note) => (
							<li key={note.id}>{note.title}</li>
						))}
					</ul>
				)}
				query={notes}
			/>
		</main>
	);
}
```

This is a whole screen. The list is live: a note that she adds here, or on her phone, appears without a reload. While the list loads she reads "Loading…", and when it cannot load she reads why and gets a "Try again" button.

In an app that was made with React, you start with [a screen](#show-data). `useClient(Notes)` gives the typed client of a module's operations; the [contract guide](https://github.com/ShivaeDev/platform/tree/main/packages/contract#readme) shows how you declare those. The examples below use this `Notes` module.

## Show data

Every component asks for its own client with `useClient`, so nothing passes one down. It is the same object at every render, and the contract has to be one that a module of the app [names](#a-page-and-its-address). **Use it directly and do not put it into an object of your own,** such as `{ notes: useClient(Notes) }`: that one is new at every render, and whatever depends on it runs again.

`useQuery` reads a query and keeps it up to date. `QueryView` shows the result, as in the screen above.

When you need more than `QueryView` gives, use the query itself:

| Field        | Says                                                                       |
| ------------ | -------------------------------------------------------------------------- |
| `data`       | the last answer, as an `Option`; it stays while the query reads again      |
| `pending`    | the query is reading                                                       |
| `refreshing` | it is reading, and there is an answer to show meanwhile                    |
| `refusal`    | why there is nothing to show, as the typed error                           |
| `denied`     | she may not read this, or no longer; `QueryView` then hides the old answer |
| `refresh`    | reads again                                                                |

A query with another input is another query, so the screen starts empty. For a search or a list with pages, keep the previous answer until the next one is there:

```ts
const found = useQuery(client.search.query({ text }), { keepPreviousData: true });
```

When she leaves a screen and comes back within five minutes, she sees the last answer at once while it reads again.

Give a place a skeleton of its own with `loading={() => <Skeleton />}` on `QueryView`.

### What just came in

When somebody else adds a row, or she adds one on her phone, it lights up for a moment in the list she has open. `useArrived` names the rows that were not there before, and `animate-arrived` fades a color out behind them:

```tsx
import { useArrived } from "@shivaedev/react/client/useArrived.ts";

function Entries({ entries }: { readonly entries: readonly Entry[] }) {
	const arrived = useArrived(entries);
	return entries.map((entry) => (
		<li className={arrived.has(entry.id) ? "animate-arrived" : undefined} key={entry.id}>
			{entry.name}
		</li>
	));
}
```

Call it where the rows are there, such as inside `QueryView`, because rows that follow an empty list are all new. When the same component can show another list, give it a `key` with the id of the list. The color is your `--primary`. To light up only what others add, look at who added the row as well: `entry.addedBy !== me && arrived.has(entry.id)`.

## Change data

`useAction` runs a command. The queries that it changes update by themselves:

```tsx
import { useAction } from "@shivaedev/react/client/resultState.ts";

function DeleteNote({ note }: { readonly note: { readonly id: number; readonly version: number } }) {
	const remove = useAction(useClient(Notes).delete, {
		notices: { onSuccess: () => ({ expiresIn: "5 seconds", message: "Note deleted" }) },
	});
	return (
		<button disabled={remove.pending} onClick={() => remove.dispatch({ id: note.id, version: note.version })} type="button">
			Delete
		</button>
	);
}
```

- `notices.onSuccess(value, input)` returns the notice that she sees. Return `undefined` for none. A notice without `expiresIn` stays until she dismisses it. While she points at the notices or has the keyboard's focus there, none of them goes. When the same words come again, they replace the notice that said them, unless it offers an action.
- `onSuccess(value, input)` and `onFailure(error, input)` run code of the screen, for example to [go to another page](#a-page-and-its-address). They do not run when she has left the screen. The command itself still finishes, and its notice appears where she is then.
- Every `dispatch` runs to its answer, also when she presses again before that, so one `useAction` serves a list with a button in every row. Where a second press must not count, disable the button while the action is `pending`.
- To fix the input or to run more than the command, write `run` in the call: `useAction({ ...client.delete, run: () => client.delete.run({ id: note.id, version: note.version }) })`. It needs no `useCallback`: a press takes the `run` of that moment. In a panel without an address of its own, such as the details beside a list, give the control the record's id as its `key`, or it keeps the answer of the first record.

A notice can offer an action, such as Undo:

```ts
const remove = useAction(client.delete, {
	notices: {
		onSuccess: (deleted) => ({
			action: { label: "Undo", run: client.restore.run({ id: deleted.id }) },
			message: `Deleted ${deleted.title}`,
		}),
	},
});
```

Once she has pressed it, the action runs to its answer, also when she dismisses the notice. Until then a notice with `expiresIn` stays, and its time starts again with the answer.

### A switch in a row

A switch has to move when she clicks it and not when the server has answered. `usePendingCommand` shows the wanted value until the list has the new one, and goes back when the command fails:

```tsx
import { usePendingCommand } from "@shivaedev/react/client/pendingCommand.ts";

function Pinned({ note }: { readonly note: { readonly id: number; readonly pinned: boolean } }) {
	const pin = usePendingCommand(useClient(Notes).pin, { value: note.pinned, wanted: (input) => input.pinned });
	return (
		<button aria-pressed={pin.value} disabled={pin.pending} onClick={() => pin.dispatch({ id: note.id, pinned: !pin.value })} type="button">
			Pinned
		</button>
	);
}
```

## Edit a record

`useCreate` makes a form for a new record, `useEditor` one for a record that exists. Both take the command that saves, and its payload gives the form its fields. [`useField`](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/react.md#show-it) binds an input.

```tsx
import { useEditor } from "@shivaedev/react/client/editor.ts";

function EditNote({ id }: { readonly id: number }) {
	const client = useClient(Notes);
	const editor = useEditor(client.update, { fixed: { id }, query: client.get.query({ id }) });
	return (
		<QueryView
			content={() => {
				if (editor.form === undefined) {
					return null;
				}
				return (
					<form method="post" onSubmit={editor.save}>
						<Title form={editor.form} />
						<button disabled={editor.saving} type="submit">
							Save
						</button>
						<p>{editor.dirty ? "Unsaved changes" : "All changes saved"}</p>
					</form>
				);
			}}
			query={editor.query}
		/>
	);
}
```

`fixed` says what the form is for, such as the id of the record. Together with the form's fields it has to give every key that the payload requires; otherwise the call does not compile, and the error names the missing field.

**The record is already on the screen**, such as one row of a list that opens in a sheet. Pass it as `row` instead of a `query`:

```ts
const editor = useEditor(client.editItem, { fixed: { itemId: item.id }, keepText: true, row: item });
```

`editor.form` is there at once and there is no `editor.query`. Each new `row` reaches the form as a new answer of a query does. `fixed` is required, because it names the record: when it changes, the form does too.

What happens to her input:

- **Somebody else changes the record.** Fields she has not touched take the new value. Her edits stay.
- **She types while a save runs.** What she typed stays and counts as unsaved.
- **A save fails.** Everything stays, and she can save again.
- **She leaves the form**, for another page or by closing its sheet, or the screen shows another record. What she did not save is gone, as if she had discarded it. A save that still runs goes on, and when it is refused, her text waits for her.
- **A new record is saved.** `useCreate` clears the form for the next one. `created` holds the result.
- **The page reloads or the browser closes.** What she typed is there again when she opens the form, for seven days. What she typed [for another person](#work-in-somebody-elses-data) waits in that person's form alone. A record that she changes then says "This is your text from before.", with a "Start over" that brings back the saved values. Signing out removes the text, and nobody else sees it. A password is never kept. [Form's guide](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/react.md#what-survives-a-reload) has the details.

The form reads `initialValues`, `fields` and `values` once. To start over with others, give the component another `key`.

**She walks around the app before she is done**, such as with a chat message or a long page of text. Pass `keepText: true` to `useCreate` or `useEditor`, and what she typed also waits when she leaves the form:

```ts
const create = useCreate(client.send, { fixed: { conversationId }, initialValues: { body: "" }, keepText: true });
```

**She adds files to what she writes**, such as a voice recording. `useAttachments` holds them, and a form with `keepText: true` that gets it as one of its `attachments` keeps them for as long as her text:

```ts
const recording = useAttachments();
const { send } = client;
const create = useCreate(
	{ ...send, run: ({ body }: typeof Written.Type) => Effect.flatMap(recording.files, (files) => sendRecorded(body, files)) },
	{ attachments: { recording }, fields: Written, initialValues: { body: "" }, keepText: true },
);
```

`recording.add([blob])` adds a file, `recording.chosen` has a `key` and a `url` for each, and `recording.remove(key)` takes one away. Each of `recording.files` has the `Blob` as its Effect `file`. A save removes the files that it sent. For photos, use `usePhotos` from [`@shivaedev/photos`](https://github.com/ShivaeDev/platform/blob/main/packages/photos/docs/react.md), which makes them small and sends them.

**An input holds text and the command wants a number.** Say with `fields` how one becomes the other:

```ts
const LineFields = Schema.Struct({ name: Schema.String, quantity: Quantity });

const create = useCreate(client.addLine, { fields: LineFields, initialValues: { name: "", quantity: "1" } });
```

`Quantity` is the schema from [form's guide](https://github.com/ShivaeDev/platform/blob/main/packages/form/docs/react.md#declare-the-form). It refuses an empty input instead of saving a 0.

**The record may not exist yet**, such as settings that she has never saved. Let the query answer with the defaults, and let the command save with [`upsert`](https://github.com/ShivaeDev/platform/tree/main/packages/sql#save-the-same-thing-twice-without-harm). Then the screen has one editor and no case for "nothing there":

```ts
export const Get = query("get", {
	*run() {
		const { id: userId } = yield* SessionUser;
		const stored = yield* (yield* SettingsRepository).findOne({ select: ["pageSize", "title"], where: { userId } });
		const { pageSize, title } = Option.getOrElse(stored, () => ({ pageSize: 25, title: "My notes" }));
		return { pageSize, title };
	},
});

export const Save = command("save", {
	payload: Settings,
	*run(input) {
		const { id: userId } = yield* SessionUser;
		const { row } = yield* (yield* SettingsRepository).upsert({ ...input, userId }, { updateColumns: ["pageSize", "title"] });
		return { pageSize: row.pageSize, title: row.title };
	},
});
```

The command returns what it saved, because the form reads it back. To read the defaults saves nothing. After the first save, every open screen of hers shows the new values.

**The record has another shape than the form.** Pass `values: (row) => …` to `useEditor`. It returns what the inputs show.

**The command needs something that is made at the moment of saving**, such as a new id or the version that the record has by then. `fixed` says what the form is for, `input` adds what is made at the moment of saving. It gets `fixed` and the values, runs once for each press and returns the whole payload, or an Effect of it. `SecureRandom` comes from `effect/crypto`:

```ts
const create = useCreate(client.addLine, {
	fields: LineFields,
	fixed: { orderId },
	initialValues: { name: "", quantity: "1" },
	input: (values) => Effect.sync(() => ({ ...values, id: SecureRandom.uuidV4Unsafe() })),
	onSuccess: close,
});
```

`onSuccess` gets the result and the values that were saved. It means the same as in [`useAction`](#change-data).

**A form stands for one record.** Put the id of that record into `fixed`, also when `input` makes the payload: a line that she began for one order must not wait in the form of another. `useEditor` also goes by its query. With a `row`, or a query that is an atom of your own, `fixed` alone names the record, and without it nothing is kept. Values that change under her hands, such as a version, belong in `input`. Creating a record and changing one are two forms, so choose between them outside.

**The save is not one command.** Pass an operation of your own with a `name`, a `run` and the `runtime` of a command, such as `{ ...client.update, name: "notes.publish", run }`. What she typed is kept under that name.

## Work in somebody else's data

A coach opens a client's diary. Put the client's account id around that part of the page:

```tsx
import { ActingFor } from "@shivaedev/react/client/ActingFor.ts";

<ActingFor subject={clientId}>
	<Diary />
	<NewEntry />
</ActingFor>;
```

`Diary` and `NewEntry` are the ones from her own page. Below `ActingFor`, `useClient` reads and writes for that person, in every module whose [`subject`](https://github.com/ShivaeDev/platform/tree/main/packages/contract#act-for-somebody-else) is a `delegatedSubject`. The other modules stay hers. When the id changes, everything below starts anew, so what she began to write for one person is never saved for the next. One `ActingFor` inside another wins for its own part.

**What stands elsewhere on the page needs an `ActingFor` of its own,** such as a component in a notice's message or in a module's `overlays`.

## Say what went wrong

You write nothing for most failures. What she sees follows from what failed:

| What failed                                                                            | What she sees                                                  |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| A save, with an error that names a field of the form                                   | the message beside that input                                  |
| A command or save, with a shared rejection such as `Conflict`, `NotFound`, `Forbidden` | a notice with the error's message                              |
| A command, because the connection is lost or the server is down                        | a notice in your app's own words, with "Try again"             |
| A save of a form for the same reason, or either because a bug occurred                 | a notice in your app's own words                               |
| The first read of a query                                                              | the message in its place, with "Try again" if that can help    |
| A later read of a query                                                                | the old answer stays, and one notice says it, with "Try again" |
| Anything, because she is no longer signed in                                           | the app checks her session and goes to sign-in                 |
| Anything unexpected, on a page [from before a deployment](#after-a-deployment)         | that the page is out of date, with Reload                      |

A query says nothing when the connection is lost, because it reads again by itself when the connection is back.

A notice goes as soon as the same command or form works. One that offers "Try again" stays while the command works with another input, because its own change is still not saved. A second try sends that input again, also after she has left the screen. The server may have done the first one already and only its answer was lost, so give what a command creates its id in the input.

### An error of your own

An error that your module declares has no default. The call does not compile until `failures` says what she sees:

```ts
const publish = useAction(client.publish, {
	failures: {
		NoteEmpty: "message",
		NoteLocked: (error) => ({ message: `${error.by} is editing this note` }),
	},
});
```

A handler gets the error and the input. It returns a notice, `"message"` for the error's own message, or `"silent"` for nothing. In a form it can also return `{ field: "title", message: "…" }`, which puts the message beside that input. You can reword a shared rejection in the same way.

`silent: true` shows nothing for any failure of the call. Then show it yourself: `useFailureWords(publish.cause)` from `@shivaedev/react/client/useFailureWords.ts` gives the words that the notice would have had, and nothing while there is no failure or a form already says it beside an input. Show it where it still stands after the person closes the dialog or sheet that started the call. If the call crashes, the server gets a report all the same.

### Where notices appear

`NoticeHost` shows them. Mount it once and hand it to [`SessionApp`](#start-the-app) as `notices`:

```tsx
import type { ReactNode } from "react";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import type { UnexpectedFailure } from "@shivaedev/client/unexpectedFailure.ts";

function words(failure: UnexpectedFailure) {
	return failure.kind === "connection" ? { message: "You are offline. Nothing was sent." } : { message: failure.message };
}

export function Notices({ children }: { readonly children: ReactNode }) {
	return <NoticeHost failure={words}>{children}</NoticeHost>;
}
```

`failure` is the one place that words what no screen can explain. `kind` is `"connection"`, `"unavailable"` for a server that is down, `"tooLarge"`, `"outdated"` for a page [from before a deployment](#after-a-deployment), or `"unexpected"`. Without it she reads a plain English sentence. `render={(notice) => …}` gives notices your own look. `notice.about` says what a notice is about: `"newVersion"` for the offer of a new version, `"feedback"` for the question from [`@shivaedev/feedback`](https://github.com/ShivaeDev/platform/tree/main/packages/feedback), and what you set as `about` for your own.

The host collects all notices in one element at the end of the page, outside your app's root. `className` places it, for example `className="fixed right-4 bottom-4 z-60 flex w-96 flex-col gap-2"`. With a `z-index` above your sheets, a notice from inside an open sheet stands above it, and she can press its buttons while the sheet stays open.

## A page and its address

A module says which pages it has. The routes are TanStack Router's own:

```tsx
import { createRoute } from "@tanstack/react-router";
import { queryRoute } from "@shivaedev/react/client/adapters/queryRoute.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

export const notesModule = clientModule({ notes: Notes }, ({ notes }) => ({
	routes: (root) => {
		const noteQuery = queryRoute(({ params }: { params: { id: string } }) => notes.get.query({ id: Number(params.id) }));
		const note = createRoute({
			component: () => <h1>{noteQuery.useQuery().data.title}</h1>,
			getParentRoute: () => root,
			path: "/notes/$id",
			staticData: { signedIn: true, title: "Note" },
			...noteQuery,
		});
		return [note];
	},
}));
```

`queryRoute` reads the query before the page appears, so in the page `useQuery().data` is the row itself and not an `Option`. The old page stays until then. The read starts as soon as she points at the link or touches it, so a `beforeLoad` or a loader of your own only reads, throws or redirects. When she goes from `/notes/1` to `/notes/2`, the page starts anew: nothing she opened or pressed on the first note shows on the second. A build with [`@shivaedev/build`](https://github.com/ShivaeDev/platform/blob/main/packages/build/docs/react.md#the-list-of-modules) finds every exported module.

**To another page by code**, after a delete for example, goes `navigate` from the context of the routes. In the page it is `const { navigate } = note.useRouteContext()`, and `navigate("/notes")` goes there. Hand it to the screen as a prop, or take it from `useRouter().options.context` in a component that belongs to no route. Do not use TanStack's `useNavigate`: it returns a Promise, which [the lint](https://github.com/ShivaeDev/platform/tree/main/packages/quality#readme) refuses in a screen.

**An editor on the page** takes the loaded row, and its form is there at once: `useEditor(notes.update, { ...noteQuery.useLoaded(), fixed: { id } })`. A component that gets the row as a prop types it with `LoadedRow` from the module of `queryRoute`.

**Search values** come in as `search`. Check them with `validateSearch: Schema.toStandardSchemaV1(Search)` on the route.

**An error of your own** needs its words here too: `queryRoute(build, { failures: { … } })`.

**A loader that does more than one read** calls `loadQuery(context.registry, atom, loaderContext)` from `@shivaedev/react/adapters/loadQuery.ts`. The page then reads with `useLoaderQuery(atom, route.useLoaderData())` from `@shivaedev/react/client/useLoaderQuery.ts`.

**Its name** is `title` in `staticData`. The tab and the browser history say "Note · Notes", with the app's name from `index.html`, and it is the heading when the page cannot load. A name that comes from data goes into the route's `head`, which the tab shows as you write it: `head: ({ loaderData }) => ({ meta: [{ title: … }] })`.

A new page puts the keyboard and the screen reader at its `<h1>`, so give each page one. A heading that comes with the data gets them when it is there, unless somebody has moved on to a field or a button by then. A page that focuses a field of its own keeps it. When the link that she followed is still there, as in a menu, the keyboard stays on it and the screen reader says the `<h1>`.

It opens at its top, and going back finds the place somebody left. That holds for the window and for a box of the shell around `<main>` that the pages scroll in.

**Going back closes an open dialog first** and stays on the page, as in the Android app. A dialog is a `<dialog>`, or an element with the role `dialog` or `alertdialog` that closes on Escape. Write `inert` on a closed drawer that is only moved off the screen, or going back tries to close it. On the first page that somebody opened, going back still leaves the site.

**A back button on a page** returns to the page it was opened from. Somebody who opened it from a link has no such page, so name one: `useBack(() => navigate("/notes"))` from `@shivaedev/react/client/useBack.ts` returns the function for the button.

### Who may open it

| `staticData`                | Opens for                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------- |
| nothing                     | everybody                                                                                |
| `{ signedIn: true }`        | signed-in people; others go to `/sign-in` and come back after it                         |
| `{ permission: ReadNotes }` | people with that permission; others see the not-found page                               |
| `{ signedOut: true }`       | visitors, for sign-up or a forgotten password; signed-in people go on to the app         |
| `{ marketing: true }`       | everybody, without the app's frame; see [below](#a-page-that-is-there-before-javascript) |

**An invitation** has `{ invitation: true, signedIn: true }`. Somebody who follows one is usually new, so a visitor goes to `/sign-up`, or to `/sign-in` if the app has no `/sign-up`, and comes back after it. On both pages `useInvited()` from `@shivaedev/react/client/useInvited.ts` says whether she came that way, so they can tell her why she is there.

Inside a page, `useCan()` from `@shivaedev/react/adapters/permissionBoundary.ts` hides what she may not use: `can(WriteNotes)`. This only hides it. The server checks every request.

### When a page is missing or fails

A query that answers `NotFound`, or that she may not read, shows the not-found page. When a page cannot load, or throws while it renders, she sees the message and "Try again" in its place; the menu around it still works, and the server gets a report. You need no error boundary.

A route's own `notFoundComponent` or `errorComponent` wins.

## Start the app

This stands in `src/client`. `startClient` puts the app into the element with the id `root`, and `SessionApp` holds the session, the pages and the connection:

```tsx
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { startClient } from "@shivaedev/react/client/start.ts";

startClient(
	<SessionApp
		app={app}
		auth={auth.actions}
		checking={<p role="status">Checking your session…</p>}
		home={Home}
		notices={Notices}
		session={auth.session}
		shell={Shell}
	/>,
);
```

- `app` is `clientApp(modules)` from `@shivaedev/react/client/app.ts`.
- `auth` and `session` come from [the session guide](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md). `checking` shows until the first session check has answered; when it fails, `loadFailure` shows until a later try succeeds.
- `shell` is the frame around every page: menu, header, footer. A module can add to it with `menu`, `overlays` and `footer` beside its `routes`; the shell reads them from `useRouter().options.context.modules`.
- A module's `crashed` is a component that shows under the page's failure to signed-in people. It gets `{ crash }`, the request id that the error log has for this failure.
- An address that does not exist shows a short page with a button to `/`. `notFound` replaces it.
- `home` is the page at `/` for signed-in people, if no module has one.
- `loadFailure` replaces the page that says a page, or the session, could not load. It receives `{ action, error, heading, message, retry, retrying }`. Write `action` on the button that calls `retry`: it says "Try again", or "Reload" when only a reload helps.

When another person signs in, everything of the previous one is gone: answers, forms and the connection.

Tell TypeScript about your app once, for typed links, a typed session and what `useAuth()` returns:

```ts
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { AuthActions } from "@shivaedev/client/Auth.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";

declare module "@shivaedev/react/client/module.ts" {
	interface Register {
		readonly auth: AuthActions;
		readonly session: RememberedSession;
	}
}

declare module "@tanstack/react-router" {
	interface Register {
		router: SessionRouter<typeof app>;
	}
}
```

**The shell needs data**, such as the name of her workspace. One module declares `shell: queryRoute(() => workspace.current.query())`, and the shell reads it with `useShellQuery()` from `@shivaedev/react/client/shellQuery.ts`. It is loaded before the first page appears, and `undefined` for a visitor.

**A link that leaves the app**, such as an invitation, starts with `hostOrigin()` from `@shivaedev/client/hostOrigin.ts`. In an installed app, `window.location.origin` is the phone and not your website. While a build renders pages, it is `http://localhost`. [`@shivaedev/native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#readme) makes that app.

## A page that is there before JavaScript

A landing page should show at once and be found by search engines. Mark its route, and the build writes it as HTML:

```tsx
createRoute({
	component: About,
	getParentRoute: () => root,
	head: () => ({ meta: [{ title: "About Notes" }, { content: "What Notes is for", name: "description" }] }),
	path: "/about",
	staticData: { marketing: true },
});
```

It renders before anybody is known, so it reads no query and has no loader and no `$id` in its path. A page that breaks this fails the build with its name and the reason. At `/`, a visitor sees the marketing page and a signed-in person sees `home`. An installed app opens on sign-in instead. [Site](https://github.com/ShivaeDev/platform/tree/main/packages/site) has the pieces of such a page, laid out for a phone and a computer.

**A page for visitors**, a route with `signedOut: true`, is written as HTML too, so sign-up and sign-in show at once. So is an invitation: its address opens with the sign-up page. The build knows no address, so an invitation first shows with `$code` for the code, and the real one arrives as soon as the app has started. What somebody has typed stays. It may read data, which then shows as loading. The host leaves an address with anything but `returnTo` in its search to the app, so a password reset never shows without its token. One with a loader or an `$id` in its path is not written, and opens as every other page.

The [build guide](https://github.com/ShivaeDev/platform/blob/main/packages/build/docs/react.md#prerendered-pages) shows how to switch this on, and what a shared link to a page or to an invitation looks like.

## Offline and back again

The app connects again by itself, and reads again what is on screen. A command that she sends in between waits up to ten seconds for the connection, and then fails with a notice that offers "Try again".

To show it, read `useConnectionStatus()` from `@shivaedev/react/client/useConnectionStatus.ts`. It is `"live"`, `"reconnecting"`, or `"waiting-for-connection"` while a command waits.

**A reload shows the last answers at once.** They are kept in her browser: up to 100 answers, which anybody who uses that browser profile can read. Signing out here removes them. Signing out on another device removes them when the app is next online here.

**A screen that must open without waiting** has its query in the module's `warm: [notes.list.query()]`. The app keeps these up to date from sign-in to sign-out, so name only the few that she opens all the time.

## After a deployment

A page that she has open when you deploy keeps running the old version. `NoticeHost` then says "A new version is ready." with Reload, and you write nothing for it. The page never reloads by itself, and Reload waits while a command has no answer. A deployment that changed nothing on the page says nothing.

If something fails that the new server may no longer know, she reads "This page is out of date. Reload it to go on." instead of an offer to try again.

The page compares its own script with the one the server serves now, so your server has to [serve the pages](https://github.com/ShivaeDev/platform/tree/main/packages/server#serve-your-pages). A visitor who is signed out learns of the new version once she signs in. A page that a service worker controls compares nothing. In an [installed app](https://github.com/ShivaeDev/platform/blob/main/packages/native/docs/page-updates.md), the same notice offers the page that the phone has downloaded, and the newer version in the store.

## Light and dark

```tsx
import { useTheme } from "@shivaedev/react/client/useTheme.ts";

function DarkButton() {
	const { choose, theme } = useTheme();
	return (
		<button aria-pressed={theme === "dark"} onClick={() => choose("dark")} type="button">
			Dark
		</button>
	);
}
```

`theme` is what she chose: `"light"`, `"dark"` or `"system"`. Her choice holds in every tab. The [build guide](https://github.com/ShivaeDev/platform/tree/main/packages/build#light-and-dark) shows the line in `index.html` and the CSS that belong to it.

## At a computer

An app made for the phone has room to spare on a computer. Give the parts that change a second look with `computer:` classes, which apply in a window of at least 1024 px with a mouse. A phone and a tablet keep the first look.

```tsx
import type { ReactNode } from "react";

export function MenuAndScreen({ children, menu }: { readonly children: ReactNode; readonly menu: ReactNode }) {
	return (
		<div className="computer:flex">
			<nav className="flex computer:w-56 computer:flex-col">{menu}</nav>
			<div className="computer:min-w-0 computer:flex-1">{children}</div>
		</div>
	);
}
```

When a screen shows something else there, such as an open note beside the list, ask `useComputer()`:

```tsx
import type { ReactNode } from "react";
import { useComputer } from "@shivaedev/react/client/useComputer.ts";

export function Beside({ children }: { readonly children: ReactNode }) {
	if (!useComputer()) {
		return null;
	}
	return <aside>{children}</aside>;
}
```

It follows the window while the page is open. A page from the build starts with the phone's look and changes at once.

An app on `@shivaedev/build` has the classes already. In a story, [`atComputer()`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/screens.md#act) puts the person there.

## Time on screen

Each of these is in a file of its name in `@shivaedev/react/client/`. They follow the clock of the app, so a story that moves its clock moves them:

- `useNow((now) => minutesAgo(note.savedAt, now))` answers a question about the time, for "5 minutes ago". `now` is in milliseconds. It asks again every minute and renders only when the answer has changed. Ask the server for the person's day and for whether something is over: a query [follows midnight](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/account-day.md) and [the moment something ends](https://github.com/ShivaeDev/platform/tree/main/packages/changes#when-only-time-changes-the-answer) on an open page. A clock that counts seconds passes `"1 second"` as the second argument.
- `useDebouncedValue(text, "300 millis")` follows a value when it has stopped changing, for a search box.
- `useDelay("450 millis")` starts something later unless you cancel it, for a long press: `start(callback)` and `cancel()`.

## Copy to the clipboard

```tsx
import { Option } from "effect";
import { useCopy } from "@shivaedev/react/client/useCopy.ts";

export function CopyButton({ text }: { readonly text: string }) {
	const copy = useCopy();
	return (
		<button onClick={() => copy.dispatch(text)} type="button">
			{Option.isSome(copy.data) ? "Copied" : "Copy"}
		</button>
	);
}
```

A browser may refuse, such as on a page without HTTPS. Then a notice asks the person to select the text and copy it, and `copy.cause` has a value for a page that wants to show the text in a field.

## Test a screen

A story [opens the whole app](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/react.md) at an address and does what a person does.

## Install

```sh
pnpm add @shivaedev/react @effect/atom-react @tanstack/react-router effect react react-dom
```

It needs Node 24 or later. Import each name from its own file; there is no root import.

## Read more

- [The session](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/session.md): sign in, sign out and the ready account page.
- [Errors and traces from the browser](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/watch-the-app.md): see on the server what goes wrong in a page.
- [How a session lives and ends](https://github.com/ShivaeDev/platform/blob/main/packages/react/docs/how-a-session-lives.md): for whoever changes this package.
