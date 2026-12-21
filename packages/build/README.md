# @shivaedev/build

An application's build setup: one import for its Vite configuration and one for its Vitest configuration. Its generator reads each defined module's `run` types and writes the wire the server encodes with and the browser decodes with, so an operation is written once, as its business logic, and the browser receives exactly what the type says. Its Vite plugin and Vitest setup run the generator wherever the files are read, and a build whose browser bundle reaches server code fails.

## Why you want this

An operation written as `payload` and `*run` has its success and rejections only as types, and types are erased. Without a generator, an application restates them as schemas by hand, and the copy drifts. With it, the module passes the generated wire and the browser imports the generated contract:

```ts
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { notesWire } from "#generated/modules/notes/Notes.ts";
import { Create } from "#modules/notes/server/Create.ts";
import { List } from "#modules/notes/server/List.ts";

export const Notes = defineModule({ name: "notes", operations: [List, Create], wire: notesWire });
```

```sh
shivaedev-build generate
```

```text
src/generated/modules/notes/Notes.ts: written
```

## Using it

### How to think about it

`generate` finds every file of the project's tsconfig that calls `defineModule`, builds one TypeScript program for them and writes one file per module at `src/generated/<the module file's path under src>`. It also finds every exported registration written `satisfies AppModule` and writes the server's module list to `src/generated/server/modules.ts`, and every exported `clientModule(...)` outside server code and writes the client's module list to `src/generated/client/modules.ts`. There is no list of modules to keep: a module is registered by its folder. The generated files are not committed, so a project runs `generate` before anything that reads them; a run whose inputs have not changed is cheap. Inside Vite and Vitest the plugin and the global setup run it; the command line covers everything else, such as a type check.

The generator never guesses. Each type `run` returns maps to the one schema whose `Type` is exactly that type, or the run stops with a refusal that says what to write instead. The compiler then checks the generated wire against `run` on every type check, through [`@shivaedev/contract`'s module checks](https://github.com/ShivaeDev/platform/tree/main/packages/contract#the-wire-and-the-browsers-contract), so a file that went stale is usually a compile error on the module that names the operation, including a success type that gains or loses an optional property at any struct position the check walks. One change is not: an optional property that only one side has on a `Schema.Struct` behind another schema, such as a transformation, a brand or `Schema.suspend`, still type-checks and is dropped on the wire or never sent. `generate --check` is the guard against it.

### Set up an application

An application's `vite.config.ts` and `vitest.config.ts` each import one function and pass only what is the application's own, such as its Vite plugins and the host routes its dev server forwards:

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { appViteConfig } from "@shivaedev/build/appViteConfig.ts";

export default appViteConfig([tailwindcss(), react()], [], ["/health"]);
```

```ts
import { appTestConfig } from "@shivaedev/build/adapters/appTestConfig.ts";

export default appTestConfig();
```

`appViteConfig` adds the generator's Vite plugin and the bundle check to the application's plugins, so `vite build` and the dev server generate first and a browser bundle that reaches server code fails the build. The dev server listens on `127.0.0.1` at port 5173 and forwards `/_platform`, `/api/auth`, `/rpc` and every path in the third argument to the application host on `127.0.0.1` at the port in `PORT`, then 3000, keeping the Host header the browser sent. It serves only modules inside Vite's allowed paths, including a module a plugin resolves to a file elsewhere, so a plugin that loads a file from outside the application needs its folder in `server.fs.allow`. The fourth argument sets the dev server's port, as in `{ webPort: 5273 }`. Path resolution follows the tsconfig.

`appTestConfig` builds on Quality's [`testProjects`](https://github.com/ShivaeDev/platform/tree/main/packages/quality#readme), resolves imports for the browser and for the server, inlines the `@shivaedev` packages for the test server and generates as Vitest's global setup, before any test file loads. Its second argument goes to `testProjects`, so `appTestConfig([], { connectionBudget: 84, connectionsPerWorker: 14 })` or `appTestConfig([], { maxWorkers: 4 })` sizes the test workers. The second argument of `appViteConfig` and the first of `appTestConfig` add export conditions for development inside a workspace, such as `["@shivaedev/source"]`; a published application passes none. `appViteConfig` adds them to Vite's own client conditions, so the browser bundle still takes a dependency's `browser` and `module` entries over its default one. `appTestConfig` adds them to Vite's own server conditions, so a test takes the `module` entry of the application's own subpath imports.

An application whose browser still imports contracts or operation files of the old operation form lists the folders that hold them, as in `{ oldFormFolders: ["src/modules/billing"] }` in the fourth argument of `appViteConfig`, and the bundle check [excuses only those files](#folders-still-on-the-old-operation-form). The option is temporary: it exists for applications still on the old operation form and goes away with that form.

The application's `package.json` names the generator once, `prepare` makes `pnpm install` write the files in a fresh checkout, and `quality lint` runs `generate` before it reads the sources, so `pnpm ready`, `quality ci` and the commit hook type-check fresh files without the type check generating again:

```json
{
	"scripts": {
		"generate": "shivaedev-build generate",
		"prepare": "pnpm generate",
		"typecheck": "tsc --noEmit"
	}
}
```

pnpm does not run `prepare` on a production install (`pnpm install --prod`), so a production install without development dependencies succeeds without the generator; the files must already be written, as `pnpm build` writes them through the Vite plugin. The folder's contents stay out of Git except a README that names the command, and `quality lint` runs the `generate` script before it reads the sources, so no configuration names the folder:

```gitignore
src/generated/*
!src/generated/README.md
```

### Generate the files

Run the command in the folder that holds the project's `tsconfig.json`:

```sh
shivaedev-build generate
shivaedev-build generate --check
```

`generate` writes each file that is missing or differs, and reports every module as `written`, `current` (derived again and equal to the file) or `unchanged, from the cache`, and the server's module list as `written` or `current`. A generated file whose first line names a module file that is gone or no longer defines a module, because it was renamed or deleted, is removed and reported as `removed`; a file under `src/generated` that the generator did not write is left alone. `--check` writes nothing and exits 1 listing each missing, stale or orphaned file with "run `pnpm generate`". A refusal exits 1 with its message, and the refused module's file is not written. For the same inputs the output is byte for byte the same.

A workspace package can run the generator from source before anything is built:

```sh
node --conditions=@shivaedev/source packages/build/src/cli.ts generate
```

### Generate inside Vite and Vitest

The dev server, the build and the tests read the generated files through Vite, so the plugin and the global setup generate before they do:

```ts
import { buildPlugin } from "@shivaedev/build/adapters/vitePlugin.ts";

export default {
	plugins: [buildPlugin()],
	test: { globalSetup: ["@shivaedev/build/adapters/vitest/setup.ts"] },
};
```

`buildPlugin` generates when `vite build` or the dev server starts, in the folder Vite runs in. A refusal stops the build, or keeps the dev server from starting, with the generator's message. While the dev server runs, a change to a file that went into any module's last run, such as an operation's `run`, generates again: each rewritten file's importers are invalidated in Vite's module graph and the browser reloads. A file under `src` that calls `defineModule`, exports a registration or exports a client module and no run has read yet, such as a module file, a `server/registration.ts` or a `client/module.tsx` created while the dev server runs, generates too, so a registration or client module created while the dev server runs joins its module list without a restart, and when the run writes a generated file that did not exist the browser reloads, so a page that failed to resolve its `#generated/...` import loads without a restart. A refusal then prints the generator's message in the terminal and shows it in the browser's error overlay, and the module's last file stays in place until the next run succeeds.

The global setup generates once before Vitest loads any test file, and a refusal stops the run before a test starts. Two runs that overlap on one project over the same sources, such as two `prepare` scripts that generate at once during an install, both succeed and leave what one run writes: every file is written whole through a rename, and a run passes over a folder or file under `src/generated` that the other run removed after it was listed.

### Server code in the browser bundle

With a generated client the browser never needs a module or its operations, so the plugin fails a client build whose module graph holds server code. It reads the bundler's module graph, from each client entry, and stops at the nearest module that is:

- a module file, one that imports `defineModule` from `@shivaedev/contract/defineModule.ts`;
- an operation file, one that imports `query` or `command` from `@shivaedev/contract/operation.ts`;
- a file under a `server/` folder;
- a Node builtin;
- `effect/sql`, imported from outside Effect (Effect's own index re-exports modules that import it, which do not count).

A package the browser must not reach, such as a job queue, is imported only from files under `server/`, so the chain ends at that folder.

An operation file is judged by the names it takes from `operation.ts`, as the bundler holds its code. A namespace import, a dynamic import or a re-export of everything takes every name, and a file that re-exports `query` or `command` is an operation file itself, so neither gets round the check. Where the module's code names `operation.ts` in no import or export statement, such as a `require()`, the check cannot tell what it takes and counts it as an operation file, and a module whose code the check cannot read fails the build with its name. A contract that imports only `stream`, such as the host's own `HostVersion`, is not an operation file, because a stream keeps its own contract, so a browser bundle that uses `@shivaedev/react`'s `deployUpdate`, which watches `HostVersion`, passes the check. An `oldFormFolders` entry whose folder holds only such contracts excuses nothing, and the build fails naming it.

The check finds `defineModule.ts`, `operation.ts` and `effect/sql` as each folder of the module graph resolves them, and as the project's root does. A workspace package that brings its own `@shivaedev/contract` or Effect, as under pnpm when only that package depends on them, is judged by the copy it imports, so its module files, operation files and SQL repositories fail the build even when the project's root resolves no contract or Effect at all. An application with no contract anywhere has no module or operation files, and its build passes the check as before.

The build fails with the import chain from the client entry to that module:

```text
Server code reached the browser bundle: src/modules/notes/Notes.ts is a module file: it calls defineModule. The import chain from the client entry:
  index.html
  → src/client.ts
  → src/screens/notes.ts
  → src/modules/notes/Notes.ts
The browser reaches a defined module through its generated client in src/generated and imports no server code.
```

The browser imports `Notes` from `#generated/modules/notes/Notes.ts` instead.

#### Folders still on the old operation form

An application moves to `defineModule` one feature at a time, and the check follows it. `oldFormFolders`, an option of `buildPlugin` and of `appViteConfig`'s fourth argument, lists the folders whose features have not moved yet:

```ts
import { buildPlugin } from "@shivaedev/build/adapters/vitePlugin.ts";

export default {
	plugins: [buildPlugin({ oldFormFolders: ["src/modules/billing", "src/modules/report-*"] })],
};
```

Each entry is a path or a glob from the project's root that names a folder. A file anywhere under a listed folder may import `query` or `command` and still reach the browser, as a contract of the old operation form does. That is all an entry excuses. The check keeps following the file's imports, so a `server/` folder, a Node builtin, `effect/sql` or an operation file of a defined module reached through it fails the build with the same chain, and so does an old-form contract in a folder the list leaves out.

An entry is removed with its folder's move. Once the browser bundle imports no such file from a listed folder, the build fails and names the entry:

```text
oldFormFolders lists folders from which the browser bundle imports no old-form contract or operation file:
  src/modules/billing
Remove each entry: the bundle check then covers its folder like the rest of the application.
```

The option is temporary: it goes away together with the old operation form.

### Prerendered marketing pages

An application whose routes include [marketing pages](https://github.com/ShivaeDev/platform/tree/main/packages/react#marketing-pages) exports them from `src/client/prerender.ts`, beside the project's tsconfig:

```ts
import { prerenderPages } from "@shivaedev/react/client/prerender.ts";
import { auth } from "#client/adapters/auth.ts";
import { routing } from "#client/routing.tsx";
import { modules } from "#generated/client/modules.ts";

export const prerender = prerenderPages(modules, { ...routing, auth: auth.actions });
```

After `vite build` writes the browser bundle, the plugin bundles that file for Node and runs its `prerender` export. Each page becomes `dist/prerendered/index.html` for `/` and `dist/prerendered/<path>.html` for any other path, and `dist/prerendered/manifest.json` lists every page's `path` and `file`. Each file is the built `index.html`, with the same hashed script. The page's markup replaces whatever the `<div id="root">` held, and the element gains a `data-prerendered` attribute so the browser knows to hydrate rather than render. The page's `head` tags go before `</head>`, and a page that names its own `<title>` or `<meta name="description">` replaces the application's, keeping the application's value in a `data-default` attribute, where the browser finds it for a route that names none. An `og:image` that names a path, as `prerenderPages`' `image` option writes it, becomes that path's address under the origin of `PUBLIC_URL`; a deployment's build without `PUBLIC_URL` then fails, saying to set it. `dist/prerendered.json` lists the pages' paths as `{ "paths": ["/", "/about"] }`, for a service worker to fetch and send those paths to the server instead of answering them with the app shell. A marketing page that breaks a rule fails the build with the route and the rule. An application without `src/client/prerender.ts` builds no second bundle and writes no `dist/prerendered` or `dist/prerendered.json`, and neither does `vite build --mode native`, whose page an [installed phone app](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone) opens from its bundle.

The Node bundle includes the application's code and the `@shivaedev` packages, and imports every other package from the application's own `node_modules`. So the pages render with the application's `effect`, `react` and `react-dom` and its installed `@shivaedev/react`. `@shivaedev/build` does not depend on `@shivaedev/react`, and an application that renders no marketing pages never installs it for the build. [`@shivaedev/server`'s `hostAssets`](https://github.com/ShivaeDev/platform/tree/main/packages/server#readme) serves the pages.

### The generated file

For the module above, the file starts with a line saying it is generated from `src/modules/notes/Notes.ts`, must not be edited and is not committed. It exports the module's wire, named after the module's `name`, the browser's contract under the module's own export name, built by `clientContract`, and a closing `ClientMatchesModule` assertion:

```ts
export const notesWire = {
	create: { rejections: { TitleTaken }, success: NoteCard },
	list: { rejections: { Unauthorized }, success: Schema.Array(Schema.Struct({ id: Schema.Number, title: Schema.String })) },
} as const;

export const Notes = clientContract({
	commands: ["create"],
	name: "notes",
	payloads: {
		create: NoteFields,
	},
	queries: ["list"],
	wire: notesWire,
});

export const notesMatchModule: ClientMatchesModule<typeof Notes, typeof NotesModule> = true;
```

The browser's contract names the module's queries and commands and carries what the browser calls them with. Payloads and the module's `middleware`, `subject` and `keyScope` are copied as written, with the imports they use. Two imports that share a name get distinct local names, so a `NoteMissing` from one file and a `NoteMissing` from another both fit. A copied value declared in the operation's own file, or imported there by a relative path, is refused, because the generated file cannot import it: move it to a module the operation imports through a package import such as `#modules/notes/model.ts`.

A query's `reads` and `readsCollections` and a command's `invalidates` are not copied. The host serves the module, so the server announces each change from the module's own keys, and the browser's queries refresh from those announcements. A key may therefore be declared in the operation's own file, beside the operation that uses it.

### The server's module list

Each module's `server/registration.ts` exports its registration written `satisfies AppModule` from `@shivaedev/server/AppModule.ts`, and the generator lists every such registration in `src/generated/server/modules.ts`, one import each, in the order of their files' paths:

```ts
import { notesRegistration } from "#modules/notes/server/registration.ts";
import { tagsRegistration } from "#modules/tags/server/registration.ts";

export const modules = [notesRegistration, tagsRegistration] as const;
```

The file starts with a line saying it is generated and must not be committed. The application composes it once, beside the registrations that are not module folders, such as its foundation, and that file does not change when a module is added:

```ts
import { appModules } from "@shivaedev/server/appModules.ts";
import { modules } from "#generated/server/modules.ts";
import { serverRegistration } from "#server/registration.ts";

export const composed = appModules([serverRegistration(modules), ...modules]);
```

The list is found by syntax: a `const` whose value is written `satisfies AppModule`, in any of the three forms, including one that serves only admin pages, ports, queues or workers, with `AppModule` imported by name or through a namespace import, and exported either as `export const` or through a separate `export { registered as tagsRegistration }`, which the list imports by its exported name. A registration that is not exported, or written `satisfies` another type, is not listed, and nothing under a `test-support` folder or in a `.test` or `.spec` file is, because a kit's registrations must never be served. Three shapes the list would otherwise leave out without a word are refused instead, with the file and the fix, and the list keeps its last content: an exported registration typed `: AppModule` or cast `as AppModule`, which also loses its module's services; an exported object with no `satisfies AppModule` that names `group` and `handlers`, names `module` beside another registration part such as `services` or `migrations`, or, under a `server` folder, names a module by reference alone or carries any registration part, since browser code may hold a module too and a registration that serves no RPCs names nothing else; and a `server/registration.ts` under a `modules` folder that exports something but no registration the list finds, such as one built by a function call:

```text
src/server/usage.ts: usage carries admin, a part of a registration, but is not written `satisfies AppModule`, so the server's module list leaves it out; write `satisfies AppModule` after its object, with AppModule imported from @shivaedev/server/AppModule.ts, or, when it is no registration, rename its admin key or stop exporting it
src/modules/tags/server/registration.ts: tagsRegistration is typed as AppModule, which leaves it out of the server's module list and loses its module's services; write `satisfies AppModule` after its object instead
```

The registration parts are read from `AppModule`'s own type in the `@shivaedev/server` the project installs: each property every form of registration may carry, such as `admin`, `migrations`, `ports`, `queues`, `requestServices`, `services` and `workers`, so a part the server adds is one the check knows. An older `@shivaedev/server` that declares `AppModule` as one interface gives each of its properties. A project without `@shivaedev/server` has no parts, so there a part marks no object, not even beside a `module` outside a `server` folder. When the installed `@shivaedev/server` resolves but its `AppModule` file declares no `AppModule` with a property every form may carry, `generate` stops and names that file, and the list keeps its last content:

```text
node_modules/@shivaedev/server/dist/AppModule.d.ts: declares no AppModule type alias or interface with a property every form of registration may carry, so the generator cannot refuse a registration written without `satisfies AppModule`; install @shivaedev/server and @shivaedev/build from the same Platform release
```
The rule has a cost: an exported object under a `server` folder that is not a registration but has a key named like a part, such as `export const listening = { ports: [3000, 3001] }`, is refused too, and its author renames the key or stops exporting the object.

The list follows the path order, so admin navigation and the order in which `appModules` composes Layers follow it. What the merged Layers provide and the migrations do not depend on it: migrations run by their number. An application that needs another order renames a module's folder, or composes that registration in its fixed file beside the foundation, written where the list does not find it, such as a function that returns it the way the starter's `serverRegistration` returns the foundation. A project whose sources import the list and that registers nothing yet gets an empty list; one that does neither, such as a library of defined modules, gets none. The list needs no program, so every run writes it again from the sources, and `--check` reports it missing or stale like any generated file.

### The client's module list

Each module's `client/module.tsx` exports its client module, built by `clientModule` from `@shivaedev/react/client/module.ts`, and the generator lists every exported `clientModule(...)` call in `src/generated/client/modules.ts`, one import each, in the order of their files' paths, exactly as it writes the server's list:

```ts
import { notesModule } from "#modules/notes/client/module.tsx";
import { tagsModule } from "#modules/tags/client/module.tsx";

export const modules = [notesModule, tagsModule] as const;
```

The application passes it to `clientApp` from `@shivaedev/react/client/app.ts` once, and that file does not change when a module is added:

```ts
import { clientApp } from "@shivaedev/react/client/app.ts";
import { modules } from "#generated/client/modules.ts";

export const clientModules = clientApp(modules);
```

A call is found when its `clientModule` is imported by name, renamed or not, or through a namespace import, and its `const` is exported as `export const` or through a separate `export { ... }`. The list skips test files and `test-support` folders, as the server's does, and never imports a file under a `server` folder, which the browser bundle must not reach: an exported `clientModule(...)` there is refused with the fix, moving it to the module's `client/module.tsx`. A `client/module.tsx` or `client/admin/module.tsx` under a `modules` folder that exports something but no client module the list finds is refused too. Menu entries, overlays and footers follow the list's path order. A project that imports the list and has no client module yet gets an empty list.

### What `run` may return

| `run` returns                                                        | The wire carries                                                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `string`, `number`, `boolean`, `bigint`, `null`, `undefined`, `void` | `Schema.String`, `Schema.Number`, `Schema.Boolean`, `Schema.BigInt`, `Schema.Null`, `Schema.Undefined`, `Schema.Void`           |
| string, number and boolean literals and their unions                 | `Schema.Literal`, `Schema.Literals`                                                                                             |
| `string` or `number` with `boolean`, `true` or `false`               | `Schema.Union`                                                                                                                  |
| `T[]` and `readonly T[]`                                             | `Schema.Array`, wrapped in `Schema.mutable` when mutable                                                                        |
| tuples of required elements, readonly or mutable                     | `Schema.Tuple`, wrapped in `Schema.mutable` when mutable                                                                        |
| plain objects, interfaces and type literals                          | `Schema.Struct`, with `Schema.optionalKey` for an optional property and `Schema.mutableKey` for a property that is not readonly |
| string-keyed records                                                 | `Schema.Record(Schema.String, …)`                                                                                               |
| a union of objects told apart by one literal property                | `Schema.Union`                                                                                                                  |
| `T \| null`                                                          | `Schema.NullOr`                                                                                                                 |
| `Date`, `DateTime.Utc`, `Option<T>`                                  | `Schema.Date`, `Schema.DateTimeUtc`, `Schema.Option`                                                                            |
| `Schema.Json`, `Schema.JsonObject`, `Schema.JsonArray`               | `Schema.Json`, `Schema.JsonObject`, `Schema.Array(Schema.Json)`                                                                 |
| an instance of an exported Schema class                              | that class, imported from its module                                                                                            |
| a branded type over a primitive, template literal, object or unknown | the one exported schema whose `Type` is that type, imported from its module                                                     |
| a union of string literals and template literals, such as an id      | the one exported schema whose `Type` is that union, imported from its module                                                    |
| a template literal, such as `` `node-${string}` ``                   | the one exported schema whose `Type` is that template literal, imported from its module                                         |
| records keyed by a branded string                                    | `Schema.Record` over that schema, checked with `Schema.isPropertyNames`                                                         |

Effect RPC encodes with `Schema.toCodecJson`, so a `Date` travels as an ISO string and arrives as a `Date`, a `bigint` travels as a string, and `NaN` and the infinities travel as strings. Each of these arrives equal to what `run` returned and of the same class. One value does not: `-0` arrives as `0`, because JSON has no `-0`.

A branded type maps to the schema it came from: the generator looks through the exported schemas of every file the module imports, directly or through others, and imports the one whose `Type` is exactly the type `run` returns, such as `export const ItemId = Schema.Number.pipe(Schema.brand("ItemId"))`, from the module that declares it. No fitting schema, or more than one, is refused with the brand's name. `run` may return the application's own alias of a brand, such as `type Price = { cents: number } & Brand.Brand<"Price">` for `Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Price"))`: a brand matches the exported schema whose `Type` it is assignable to and from, while an alias whose fields differ is refused with the brand's name. A brand is told by Effect's `Brand` in its type, not by its shape, so a brand over an object or `unknown` maps the same way, such as `Schema.Unknown.pipe(Schema.refine(isComputed), Schema.brand("StoredComputed"))` or `Schema.Struct({ cents: Schema.Number }).pipe(Schema.brand("Price"))`. The generator checks nothing more about such a brand's values: a value its guard rejects, or one that is not JSON, such as one holding a `NaN`, cannot be encoded at run time, as inside `Schema.Json`. The browser decodes with the same schema and runs its guard again, so the brand's schema and its guard live in a client-safe model file, as a primitive brand's schema does, and the Vite plugin's bundle check fails a build whose browser bundle reaches server code through them; a guard that may only run on the server is unsupported. A template literal, alone or in a union with string literals, maps the same way, because no Effect schema can be written from the type alone: export one schema such as `export const NodeId = Schema.Union([Schema.Literal("root"), Schema.TemplateLiteral(["node-", Schema.String])])`. A union matches the exported schema whose `Type` has the same members, so `run` may return the application's own alias of it, and `NodeId | null` and an optional `NodeId` property travel as `Schema.NullOr(NodeId)` and `Schema.optionalKey(NodeId)`. A union of several such ids, or of a branded type with literals, such as `ItemId | "none"`, travels only as one exported schema whose `Type` is that whole union; without one, the refusal names the union to export. A record keyed by a branded string carries `Schema.isPropertyNames` with the brand's schema, because `Schema.Record` alone drops a key its key schema rejects; with the check, such a key fails the encoding.

A class instance and a same-shaped interface are told apart by declaration: a helper typed to return an interface with the fields of a Schema class is written as a struct, and an instance of the class as the class.

An optional property is written with `?` under `exactOptionalPropertyTypes`, such as `flag?: boolean` or `reviewedAt?: Date | null`, and an absent key is the only way to leave it out.

Anything else is refused, such as a `Map`, a class that is not a Schema class or not exported, a function, `any`, `unknown`, `string | number` or `string | bigint` (a NaN or infinite number and a bigint travel as strings), an enum, a branded type, a template literal or a union with a template literal or a branded type with no exported schema or more than one, a type that contains itself other than Effect's JSON types, a tuple with optional or rest elements, a record whose keys are neither `string` nor a branded string, such as one keyed by a branded number, a `Record` or a mapped type such as `{ [L in Letter]: number }` (also behind `Partial`, `Readonly` or `Required`) whose keys include a branded literal such as `Letter = ("a" | "b") & Brand<"Letter">` (TypeScript keeps no property for such a key), a mapped type whose keys come through a type parameter, such as `Counts<Letter>` with `type Counts<K extends string> = { [P in K]: number }` or a generic interface's member, when it ends with neither properties nor an index signature (its keys cannot be read, so this also refuses `Counts<never>`: write `{}` for an object meant to be empty; keys derived from a type parameter, such as `K | "c"`, `K & string` or `keyof T` in the application's own alias, are not checked), a `Partial` record (its values may be `undefined`, which the plain record's may not), `null | undefined` (the wire would turn one into the other), a property typed `T | undefined`, or an optional property typed `T | undefined`:

```text
refused.returnsMap: run returns Map<string, number> at success, which has no exact wire form; return a plain object, an array or a string-keyed record
```

The path after `at` points into the returned value, such as `success.summary`.

A `Redacted` value never leaves the server. An operation whose success holds one is refused wherever it sits: in the returned object, an array, a record, a union or an `Option`, or a field of an exported Schema or Model class that the wire would otherwise carry by name, such as a stored row with a [server-only field](https://github.com/ShivaeDev/platform/tree/main/packages/sql#fields-that-never-leave-the-server), even a class whose fields lead back to itself. Return a public shape of the row instead, such as `{ id: row.id, owner: row.owner }`. A payload may still carry a `Redacted`, such as a password in a sign-in command.

```text
accounts.returnsRow: run returns a Redacted value at success.digest, a field of the Schema class Credential, which never leaves the server; return a public shape without that field, such as an object of the fields the browser needs
```

### Rejections

An operation's rejections are the tagged failures of its `run` and, for a query, of its read policy, each the exported class it is raised as and imported from the module that declares it. Two classes of the same shape and tag are different rejections: the generated file imports the one `run` raises. A failure that states `isRetryable`, a `SchemaError`, a `QueryReadDenied` and the automatic `InternalServerError` and `ServiceUnavailable` are left out, and nothing adds a `Conflict`. Any failure class with an `isRetryable` property is infrastructure and reaches the browser as one of the two automatic failures, so never put `isRetryable` on a rejection the browser should receive. A failure without a `_tag`, whose class is not exported, whose class is not a Schema class, such as a `Data.TaggedError`, or whose class is declared in the operation's own file, which the browser must not import, is refused:

```text
refused.failsUntagged: run fails with string, which has no _tag; fail with an exported tagged error class instead
```

### Staying current

Each module's inputs are the contents of every project file in its import graph, its tsconfig and the files it extends, the project's declaration files, which can declare global types, the lockfile, which stands in for installed packages, and the generator's own code and TypeScript's version. They are recorded under `node_modules/.cache/@shivaedev/build/`. A run whose inputs are unchanged builds no program and reports the module as unchanged; a generated file removed meanwhile comes back from the cache. Files are written only when their content differs, through a fresh file renamed into place, so a reader never sees half a file.

A run in the dev server after a save that changes a module's inputs builds a program again, and later programs of one process reuse the declaration files the first one parsed. On a developer laptop, the first run takes about 0.8 s and each regeneration about 0.15 s for this package's fixture notes module of seven operations; for the starter's notes module written as a defined module, nine operations over SQL, identity and rate limiting, the first run takes about 1.4 s and each regeneration about 0.4 s.

A run that builds a program takes the machine-wide [heavy lock](https://github.com/ShivaeDev/platform/tree/main/packages/heavy-lock), so it waits while another heavy run holds it; an unchanged run does not.

`ClientMatchesModule` compares the operations and their payloads, successes and rejections. A changed key scope changes the generated file, so `generate --check` reports the file stale and the next `generate` writes the change. A changed `invalidates` or `reads` leaves the generated file as it is, so `generate` reports it `current`.

### Limits

- The plugin and the global setup take the nearest folder at or above Vite's and Vitest's root that holds a `tsconfig.json` as the project folder, so a root inside the project, such as `src/client`, generates, watches and checks the bundle as one at the project does. A `tsconfig.json` that holds no files of its own, only references to other projects, is refused: the package that holds the modules needs a `tsconfig.json` that includes them.
- It reads types through TypeScript 6's API, while this repository type-checks with TypeScript 7; a disagreement between the two shows as a compile error on the module.
- An invalid `Date`, a NaN or infinite number inside a `Schema.Json` value and a value or a record key that fails its brand's checks cannot be encoded, so the caller gets `InternalServerError`.
- A module file must lie under `src`, define exactly one module and export it as a const.
