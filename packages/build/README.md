# @shivaedev/build

You write an operation once, on the server, and the browser gets a typed client for it. This package writes that client from the types of your code, and sets up Vite and Vitest so that it is always there and always current.

```ts
import { query } from "@shivaedev/contract/operation.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const List = query("list", {
	*run() {
		const repository = yield* NotesRepository;
		const { id: userId } = yield* SessionUser;
		return yield* repository.findMany({ select: ["id", "title"], where: { userId } });
	},
});
```

Nowhere do you say what `list` returns or how it can fail. The generator reads both from `run`, and a screen imports the result:

```ts
import { Notes } from "#generated/modules/notes/Notes.ts";
```

It never guesses. A type that cannot travel exactly as it is stops the build, with a message that says what to write instead.

## Set up an application

A new app has all of this. In another one, add the two configurations:

```ts
import tailwindcss from "@tailwindcss/vite";
import { appViteConfig } from "@shivaedev/build/appViteConfig.ts";

export default appViteConfig([tailwindcss()]);
```

```ts
import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";

export default appTestConfig();
```

The first is `vite.config.ts`. An app on React adds `react()` from `@vitejs/plugin-react` to its list. The dev server runs on port 5173 and sends `/rpc`, `/mcp`, `/calendar/callback`, `/push/answer` and everything under `/api/`, `/_platform` and `/.well-known` on to your host, on the port in `PORT` or 3000. Every other address is a page of your app, so begin the addresses of your own routes with `/api/`. To run a second app beside this one, give it [two ports of its own](#run-two-apps-at-once).

The build puts the libraries that every page needs into a file of their own. After a deployment that changes only your code, a returning browser fetches your code again and keeps the libraries. A library that only a lazy page imports loads with that page. Your code that the first page needs is one file, and so is what four or more lazy pages share, because a phone takes longer to open many small files than a few larger ones.

The second is `vitest.config.ts`. It reads `.env.local` from the folder that Vitest starts in, when there is one, so `pnpm vitest` and an editor test with the same settings as your test script; a variable that is already set wins. [Quality](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/vitest.md) explains the test projects and how to run with fewer workers.

Your stylesheet imports Tailwind and gives the colors their values:

```css
@import "tailwindcss" source("../");

:root {
	--background: #ffffff;
	--foreground: #0a0a0a;
	--card: #ffffff;
	--muted-foreground: #666666;
}
```

The build adds the rest behind that import: the names that make `bg-card` and `text-muted-foreground` classes, the variants of stock shadcn components such as `data-horizontal:`, `dark:` for the page's `dark` class, which `<html data-theme>` keeps current, and the classes of the ready admin pages. [tailwind.css](https://github.com/ShivaeDev/platform/blob/main/packages/admin/tailwind.css) has the whole list. A color that is used but has no value stops `vite build`, with its name.

Then add the scripts and the import path to `package.json`:

```json
{
	"imports": {
		"#*": "./src/*"
	},
	"scripts": {
		"dev": "shivaedev-build dev",
		"generate": "shivaedev-build generate",
		"prepare": "pnpm generate"
	}
}
```

And keep the generated files out of Git:

```gitignore
src/generated/*
!src/generated/README.md
```

## Develop

`shivaedev-build dev`, your `dev` script, prepares the databases, migrates them and runs Vite, the server and, if the app has one, the worker. It starts them from [`src/server/main.ts`](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app).

Save, and look at the page:

- **A file that the server or the worker loads** restarts both, once, after the client is generated.
- **A file in a `migrations` folder** is applied first. If the migration fails, its message is in the terminal and the app keeps running as it was. Repair the file and save. A migration that is applied already is not applied again: write a new one, or [start with an empty database](https://github.com/ShivaeDev/platform/blob/main/packages/server/README.md#develop-on-your-machine).
- **A server or worker that ends on a mistake** starts again with your next save.

If the app has a `src/nativeApp.ts`, a window as narrow as a phone shows a clock and leaves the space of a phone's bars, as [the installed app](https://github.com/ShivaeDev/platform/tree/main/packages/native#what-your-screens-have-to-do) does. Scroll once: a header that slides behind the clock does so on every phone. The website that you build shows none of this.

### Run two apps at once

Give the second one two ports of its own in its `.env.local`:

```sh
PORT=3100
PUBLIC_URL=http://127.0.0.1:5273
```

The dev server, the links in mails and `pnpm browser-check` follow `PUBLIC_URL`, and the host listens on `PORT`.

## Add an operation

1. Write it in a file of its own, under the module's `server/` folder.
2. Add it to the module, and pass the module its generated wire:

   ```ts
   import { defineModule } from "@shivaedev/contract/defineModule.ts";
   import { notesWire } from "#generated/modules/notes/Notes.ts";
   import { List } from "#modules/notes/server/List.ts";

   export const Notes = defineModule({ name: "notes", operations: [List], wire: notesWire });
   ```

3. Save. `pnpm dev` writes the client again, restarts the server and reloads the page.

The generated file has the path of the module file: `src/modules/notes/Notes.ts` becomes `src/generated/modules/notes/Notes.ts`. The wire is named after the module's `name`, so `notes` gives `notesWire`.

Installing, the dev server, the tests, `pnpm lint` and `vite build` all generate first. **`tsc` alone does not**, and it does not notice every client that is out of date. Run `pnpm generate` before it.

Put what the browser needs too, such as a payload, an error class or a branded id, into a file that the operation imports, such as the module's `model.ts`. The browser cannot import the operation's own file.

## What `run` may return

| You return                                                                       | The browser gets                                          |
| -------------------------------------------------------------------------------- | --------------------------------------------------------- |
| text, numbers, booleans, `bigint`, `null`, nothing                               | the same                                                  |
| objects, arrays, tuples, records with text keys                                  | the same, with every optional field still optional        |
| `Date`, `DateTime.Utc`, `Option`                                                 | the same, not a string                                    |
| a union of literals, or of objects that one literal field tells apart            | the same                                                  |
| an instance of an exported Schema class                                          | an instance of that class                                 |
| a branded type, or a template literal such as `` `node-${string}` ``             | the same, when exactly one exported schema has that type  |
| `Schema.Json`                                                                    | the same                                                  |
| a `Map`, a `Set`, an enum, a function, `any`, `unknown`, or `string` \| `number` | nothing: the generator refuses it                         |
| a type that contains itself, or a field that is `undefined` instead of left out  | nothing: the generator refuses it                         |
| a `Redacted`, also deep inside a stored row                                      | nothing: the generator refuses it, because it is a secret |

A refusal names the operation, the type, where it sits and the way out:

```text
refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record
```

For a row with a secret, return an object of the fields that the browser needs, as in `{ id: row.id, owner: row.owner }`.

The types say nothing about a number that is not finite inside `Schema.Json`, an invalid `Date` or a value that breaks its brand's own check. Such a value fails when it is sent, and the browser gets `InternalServerError`.

## Fail so that the browser can tell

Every tagged error that `run` can fail with reaches the browser as the same class. It has to be an exported Schema class, from a file that the operation imports:

```ts
import { Schema } from "effect";

export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", { title: Schema.String }) {}
```

An error of yours that means an outage, such as a catalog that does not answer, carries `isRetryable = true`:

```ts
import { Data } from "effect";

export class CatalogDown extends Data.TaggedError("CatalogDown")<{ readonly cause: unknown }> {
	readonly isRetryable = true;
}
```

The screen then gets `ServiceUnavailable` in [the words that your app chose](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme), and the class stays on the server.

## The server's module list

You do not keep a list of modules. Every module that a file exports is served. What else a feature brings, such as services, jobs and migrations, stands in an exported registration that is written `satisfies AppModule`. Both join `src/generated/server/modules.ts`:

```ts
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const notesRegistration = {
	services: NotesRepository.layer,
} satisfies AppModule;
```

Your [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) composes the list once, and that file stays as it is when a module joins:

```ts
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { foundation } from "#server/foundation.ts";

export const app = {
	database: {},
	modules: appModules([foundation(), ...modules]),
} satisfies AppDescription;
```

`foundation` stands for what belongs to no module. It is a function that returns its registration, so the list does not find it a second time.

A registration names only modules of packages, such as `module: Account`. The order is that of the files' paths, registrations first. A registration that the list would miss, such as one typed `: AppModule`, is refused. So is an exported object under `server/` that has a key such as `ports` or `admin` and is no registration: rename the key, or do not export the object.

## The list of pages

Every exported `page` joins `src/generated/client/pages.ts`. Your app has its addresses, its links and its lazy loading from that list, and [Pages](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/pages.md) shows how to write one.

In an app on React, every exported `clientModule(...)` from [`@shivaedev/react`](https://github.com/ShivaeDev/platform/tree/main/packages/react#readme), which belongs in the module's `client/module.tsx`, joins `src/generated/client/modules.ts`, and your app passes the list on once:

```ts
import { clientApp } from "@shivaedev/react/client/app.ts";
import { modules } from "#generated/client/modules.ts";

export const clientModules = clientApp(modules);
```

Its `adminScreen(...)`s join `src/generated/client/adminScreens.ts` for the [admin area](https://github.com/ShivaeDev/platform/blob/main/packages/admin/docs/react.md#add-the-area) in the same way.

## Keep server code out of the browser

`vite build` fails when the browser's bundle reaches a module, an operation, a file under a `server/` folder, a Node builtin or `effect/sql`. It shows the way there:

```text
Server code reached the browser bundle: src/modules/notes/Notes.ts is a module file: it calls defineModule. The import chain from the client entry:
  index.html
  → src/client.ts
  → src/screens/notes.ts
  → src/modules/notes/Notes.ts
The browser reaches a defined module through its generated client in src/generated and imports no server code.
```

Look for the first import in the chain that should not be there. Here `src/screens/notes.ts` should import `Notes` from `#generated/modules/notes/Notes.ts`.

The dev server shows the same message over the page as soon as the browser asks for a module, an operation or a file under `server/`. A Node builtin or `effect/sql` that a browser file imports itself shows first in the build. Import a package that only the server may use, such as a job queue, only from files under `server/`.

## Prerendered marketing pages

Mark a page with `prerendered: true`, and export the finished pages from `src/client/prerender.ts`:

```ts
import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

export const prerender = prerenderApp(app);
```

An app on React marks [the route](https://github.com/ShivaeDev/platform/tree/main/packages/react#a-page-that-is-there-before-javascript) and exports this instead:

```ts
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { prerenderPages } from "@shivaedev/react/client/prerender.ts";
import { routing } from "#client/routing.tsx";
import { modules } from "#generated/client/modules.ts";

export const prerender = prerenderPages(modules, { ...routing, auth: makeAuth().actions });
```

`vite build` then writes each page as finished HTML to `dist/prerendered`, and [the host](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) serves it. A page's own title and description replace the ones in `index.html`. The build also writes `sitemap.xml` with these pages and a `robots.txt` that names it. Pages for visitors, such as sign-up, are written as well, but are not in that list.

### The picture of a shared link

Somebody who pastes a link to such a page into a chat gets a wide picture with the page's headline. You write nothing for it: the build draws one per page from its title and description, with the name, the first SVG or PNG icon and the stylesheet that `index.html` names. If the title is only the app's name, the description becomes the headline.

For a picture of your own on your first page, put a PNG of 1200 by 630 pixels at `public/share.png`. Every address that has no page of its own shows it too.

For a look of your own on every page, pass one function, and every page's picture is drawn with it:

```ts
export const prerender = prerenderApp(app, {
	picture: (h, { description, title }) =>
		h.div
			.class("bg-primary text-primary-foreground flex size-full flex-col justify-between p-16")
			.children(Mark(h), h.div.class("text-7xl font-bold").children(title), h.div.class("text-3xl").children(description ?? "")),
});
```

An app on React passes a component:

```tsx
import type { SharePictureProps } from "@shivaedev/react/client/SharedWords.ts";

export function SharePicture({ description, title }: SharePictureProps) {
	return (
		<div className="bg-primary text-primary-foreground flex h-full w-full flex-col justify-between p-16">
			<Mark />
			<div className="text-7xl font-bold">{title}</div>
			<div className="text-3xl">{description}</div>
		</div>
	);
}

export const prerender = prerenderPages(modules, { ...routing, auth: makeAuth().actions, picture: SharePicture });
```

It is 1200 by 630 pixels and has your stylesheet's colors, classes and fonts. It is drawn by [satori](https://github.com/vercel/satori) and not by a browser, so an element with several children needs `flex`, a component uses no hooks, and a variable font shows its regular weight. For words that only the picture and the preview should have, give the page a [`linkPreview`](#the-preview-of-an-invitation), or on React the route an `og:title` or `og:description` in its `head`. A route with its own `og:image`, written with its whole address, gets no other picture.

### Every other address

A link to any other page of your app, such as a note, says only what `index.html` says: the app's name and its description, with the picture of the page at `/` or one drawn from these words. This needs no `src/client/prerender.ts`. A page that everybody may open, such as an event, gets words from its data with [`linkPreview`](https://github.com/ShivaeDev/platform/tree/main/packages/server#what-a-link-to-a-page-shows). A page behind a sign-in never gets words of its own, because everybody with the link sees the preview.

### The preview of an invitation

Give a page whose address carries a code a `linkPreview`, and its links say that they are an invitation:

```ts
export const JoinPage = page("/join/:code", {
	linkPreview: { title: "You are invited", description: "Open the link to join." },
	…
});
```

On React, mark the route:

```tsx
createRoute({
	component: Join,
	getParentRoute: () => root,
	head: () => ({ meta: [{ title: "You are invited" }, { content: "Open the link to join.", name: "description" }] }),
	path: "/join/$code",
	staticData: { invitation: true, signedIn: true },
});
```

Everybody who gets the link sees the preview, so it is the same for every code: on React a `head` that reads the code or loaded data fails the build. A visitor who opens the address is led to sign in, somebody who is signed in sees the app, and search engines are told to leave it out.

### Service workers and installed apps

For a service worker, `dist/prerendered.json` lists the paths that it must leave to the server.

`vite build --mode native` writes none of these pages, because an [installed app](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone) starts from its own bundle.

## The icon on a home screen

Name one SVG in `index.html`, as `<link href="/favicon.svg" rel="icon" />`. `vite build` draws the icon for an iPhone's home screen and two for Android from it, and writes a web manifest with the app's name and the stylesheet's `--background`. An icon that leaves its edges empty stands on that color. If your `index.html` names an `apple-touch-icon` or a `manifest` itself, yours stays.

## Light and dark

Write `data-theme="system"` on the `<html>` of your `index.html`, or `"light"` or `"dark"`. Every page then gets a small script in its head that turns it [light or dark](https://github.com/ShivaeDev/platform/tree/main/packages/react#light-and-dark) before the first paint, so it never flashes in the wrong color. That holds for the dev server, the built page, the prerendered pages and an installed app.

Without the attribute there is no script. If your app sends a `script-src` content security policy, allow this one, because it is inline.

## When something is wrong

| You see                                         | Why, and what to do                                                                                   |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| a message over the page while you work          | The generator refused something. The last client stays in use until you save a repair.                |
| `imports from "…", which resolves to nothing`   | An operation imports a file that is not there yet. Write the file, and the page comes back by itself. |
| a type error with `the generated file is stale` | The client is older than the operation. Run `pnpm generate`.                                          |
| `Port 5173 is already in use`                   | Another dev server runs. Stop it, or give this one [ports of its own](#run-two-apps-at-once).         |

`shivaedev-build generate --check` writes nothing and fails when a file is missing or out of date.

## Install

An app from `pnpm create @shivaedev/app` already has it. Another one adds it with:

```sh
pnpm add --save-dev @shivaedev/build vite vitest
```
