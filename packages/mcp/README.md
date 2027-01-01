# @shivaedev/mcp

Lets AI clients, such as Claude, work with your app. A person connects their client once and signs in. The client then uses the tools you give it, as that person and with that person's permissions.

```ts
import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { mcpTools } from "@shivaedev/mcp/mcpTools.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

const ListNotes = Tool.make("list_notes", {
	description: "List the notes of the connected person, newest first.",
	success: Schema.Struct({ notes: Schema.Array(Schema.Struct({ id: Schema.Int, title: Schema.String })) }),
	failure: Schema.Union([ServiceUnavailable, InternalServerError]),
})
	.annotate(Tool.Title, "List notes")
	.annotate(Tool.Readonly, true);

const NoteTools = Toolkit.make(ListNotes);

export const noteTools = mcpTools(NoteTools, {
	"list_notes": () =>
		Effect.gen(function* () {
			const repository = yield* NotesRepository;
			const { id: userId } = yield* SessionUser;
			const notes = yield* repository.findMany({
				orderBy: { direction: "desc", field: "id" },
				select: ["id", "title"],
				where: { userId },
			});
			return { notes };
		}),
});
```

A client that Ada connected sees `list_notes`, and gets Ada's notes from it. The model reads the `description` to decide when to use a tool, so write there what a person would need to know.

Tools for one person's own computer need no app and no sign-in: [serve them from a local program](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/local-program.md).

## Add it to the app

Your app is also the place where people sign their client in. This needs [Better Auth on your app](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app) and one more library:

```sh
pnpm add "@better-auth/oauth-provider@$(node -p "require('./node_modules/better-auth/package.json').version")"
```

This takes the version of your `better-auth`. Keep the two versions the same, or TypeScript finds errors all over your sign-in.

1. Add the two sign-in plugins to your auth declaration:

   ```ts
   import { jwt } from "better-auth/plugins";
   import { mcpProvider } from "@shivaedev/mcp/server/adapters/betterAuth.ts";

   export const AppAuth = defineAuth({ defaultRole: "member", options: { plugins: [jwt(), mcpProvider()] }, roles: AppAccess });
   ```

   Keep what the declaration has already, other plugins too. A client that you have never heard of can introduce itself, and people sign in on your page at `/sign-in`.

2. Add the tables of the plugins with a [new migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later).

3. In `src/server/web.ts`, build the endpoint:

   ```ts
   import { betterAuthMcp } from "@shivaedev/mcp/server/adapters/betterAuth.ts";

   const mounted = yield* betterAuthMount(AppAuth, { emails });
   const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", version: "1" });
   ```

   It answers at `/mcp` under your `PUBLIC_URL`.

   Then return `Layer.mergeAll(mounted.routes, mcp.routes)` as the `routes` of the [web server](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app), and `mounted.sessions` as its `sessions`, as before.

   `instructions` is optional text for the model, sent when a client connects. Write there the rules that hold across your tools, such as `"Call list_notes before you change a note."`; what concerns one tool belongs in its `description`.

4. Add the page that asks the person, and the one that shows the programs they connected. An app whose screens are React [adds them to its modules](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/react.md).

   ```ts
   // src/client/AppRoute.ts
   import { programRoutes } from "@shivaedev/mcp/client/ui/programRoutes.ts";

   export const AppRoute = Router.navigable(Route.union({ ...accountRoutes, ...programRoutes, ...routes }));
   ```

   ```ts
   // src/client/api.ts
   import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";

   export const { api, client } = connect({ ...contracts, account: Account, connectedClients: ConnectedClients });
   ```

   ```ts
   // among the `pages` of sessionApp in src/client/app.ts
   import { programPages } from "@shivaedev/mcp/client/ui/programPages.ts";

   ...programPages({ can: ["read your notes", "add and remove notes"] }),
   ```

   The lines of `can` stand under "It can", and the person reads them just before they allow it. Write one short line for each kind of thing your tools read or change, in the person's words, and update them when you add tools. The pages call the app by the `<title>` of your `index.html`.

   The second page also needs [its module on the server](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md).

   After the sign-in the first page asks "Let a program use Notes as you?" at `/consent`, and shows which account is signed in and where the answer goes. It shows the name of the program too, and says that the program chose it and that what it reads goes to whoever runs it. Either answer takes the person back to their client. A request that has expired or that somebody changed shows no Allow. [A guest](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/guests.md) reads that connecting a program needs an account of their own, and the server refuses their consent.

   Your sign-in page needs nothing for this when it uses [`accountClient`](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app). **Leave `oauthProviderClient()` out of your auth client.** It also sends a request that has expired, and then the right password is refused.

People now add `https://app.example.com/mcp` to their client, or `http://127.0.0.1:5173/mcp` while you develop.

Every client that speaks MCP over HTTP can connect, from version `2025-03-26` on. A client older than `2026-07-28`, such as Codex, works in a session, and your next deploy ends that session. Codex then starts a new one by itself. In a client that does not, people connect again, without a new sign-in.

A ready page gives people this address to copy, and [lets them see their clients and disconnect one](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md).

A script or a scheduled job cannot sign in. [A personal token](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md) lets it in instead.

## Write a tool

A tool takes `parameters`, and says in `failure` what can go wrong:

```ts
const ReadNote = Tool.make("read_note", {
	description: "Read one note of the connected person. Its id comes from list_notes.",
	parameters: Schema.Struct({ id: Schema.Int }),
	success: Schema.Struct({ title: Schema.String }),
	failure: Schema.Union([NotFound, ServiceUnavailable, InternalServerError]),
})
	.annotate(Tool.Title, "Read a note")
	.annotate(Tool.Readonly, true);
```

Its handler may use any service of your host, and the person who calls. TypeScript finds the ones it uses, and refuses an app that does not have them.

| The handler                                  | The client gets                                               |
| -------------------------------------------- | ------------------------------------------------------------- |
| succeeds                                     | the result                                                    |
| is called with parameters that do not fit    | your Schema's message. The handler does not run.              |
| fails with something in `failure`            | its message, such as `Note not found`                         |
| cannot reach the database or another service | what `wording.unavailable` of your `appModules` says          |
| fails with anything else                     | what its `wording.message` says. The cause stays in your log. |

The last two need `ServiceUnavailable` and `InternalServerError` in every `failure`, and a tool without them does not compile. Make `success` a `Schema.Struct`, even for a single text, so that the client receives data and not only prose.

When a page of your app does the same as the tool, let both call one function. A check that only the page makes does not protect the tool. A check that asks [which accounts a person has](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/who-may-sign-in.md#read-which-accounts-a-person-has), such as their GitHub account, works in a tool too, with `LinkedAccounts`.

Annotations tell the client how careful to be: `Tool.Readonly`, `Tool.Destructive`, `Tool.Idempotent` for a call that may be repeated, and `Tool.OpenWorld` for one that reaches outside your app. A client may ask the person before a tool that is not read-only. They are only hints and protect nothing.

A tool that uses a [service](https://github.com/ShivaeDev/platform/tree/main/packages/service#readme) built for each request gives its handler the service's Layer:

```ts
"list_spaces": () => Spaces.use((spaces) => spaces.mine()).pipe(Effect.provide(Spaces.layer)),
```

A tool can ask the person for more before it acts, by failing with Effect's `McpSchema.InputRequired`. **The answer and the `requestState` that come back are unsigned, so check them like any other input**, and check again what the person may do. Clients older than `2026-07-28` cannot be asked, and get an error instead.

## Give a tool to some people only

Put it in an audience with a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/access#readme):

```ts
audiences: [{ tools: noteTools }, { permission: ReadStatistics, tools: statisticsTools }],
```

Everybody who is signed in gets the first tools. The others are there only for people whose role grants `ReadStatistics`: for everybody else the client neither lists them nor can call them by name. A new role counts from the next call, without connecting again.

Tools that read the errors and failed jobs of your app, for its admins, [are ready](https://github.com/ShivaeDev/platform/tree/main/packages/admin#let-an-assistant-read-errors-and-failed-jobs).

A tool name may appear only once in an endpoint. Otherwise the app does not start, and says which two audiences have it.

## When a client cannot connect

| Status | What it means                                                                                                                                                                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401`  | The person has to sign in: the token is missing, wrong or expired, they were banned, or the client was disconnected or its token removed. When one part of the token is wrong, the log names it, as in `MCP access token has a missing or invalid aud claim`. |
| `403`  | A web page called the endpoint. Only programs may.                                                                                                                                                                                                            |
| `503`  | Your database could not say who this is. The client can try again without a new sign-in. The log has the cause.                                                                                                                                               |

`iss` or `aud` in the log nearly always means that `PUBLIC_URL` is not the address that people use.

## Test it

In a story, `aiClient` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme) is Claude, connected as a person. Nobody has to sign in. Give it your list of audiences and the person's `SessionUser`, with `providerAccounts: [{ providerId: "github", accountId: "1001" }]` if a tool asks for their accounts:

```ts
import { aiClient } from "@shivaedev/test-kits/mcp/aiClient.ts";

const { user: ada } = yield* host.signedIn("ada");
const claude = yield* aiClient(audiences, ada);

yield* claude.tools(); // ["list_notes", "read_note"]
yield* claude.calls("read_note", { id: 7 }); // { answer: { title: "Milk" } }
yield* claude.calls("read_note", { id: 8 }); // { refused: "Note not found" }
```

The answers are what a real client gets, with one addition. When a tool breaks, a client is told only that something went wrong. Here `cause` beside `refused` says what it was, so a failed story shows it.

Your tools take their services from the running app: end the verb that calls them with `Effect.provide(host.context)`. The package tests the sign-in itself.

When the story is about the connection, such as your consent page or the list of connected apps, start [your app](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/README.md#the-running-app) and let a signed-in person connect Claude for real. `behindProxy` gives the app its public address. Without it every call is `MCP HTTP status 401`, because the address of your endpoint is not the one the story uses:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { assistantAsks, connectedAssistant } from "@shivaedev/test-kits/mcp/assistant.ts";

const host = yield* startedHost(app, web, { behindProxy: true });
const ada = yield* host.signedIn("ada");

const { page } = yield* assistantAsks(ada); // the path of your consent page, with Claude's request in it

const claude = yield* connectedAssistant(host.baseUrl, ada); // Ada has allowed it
yield* claude.calls("read_note", { id: 7 }); // { answer: { title: "Milk" } }
```

`claude.clientId` is what your app disconnects. After that, every call is `{ refused: "MCP HTTP status 401" }`. A page test without a visitor gives its own `request(path, init)`, which sends the person's cookies and the origin of your app.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/mcp effect
```
