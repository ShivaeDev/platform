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
	failure: Schema.Union([ServiceUnavailable, InternalServerError]),
	success: Schema.Struct({ notes: Schema.Array(Schema.Struct({ id: Schema.Int, title: Schema.String })) }),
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

People sign their client in at your app. This needs [Better Auth on your app](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app) and one more library:

```sh
pnpm add "@better-auth/oauth-provider@$(node -p "require('./node_modules/better-auth/package.json').version")"
```

Keep its version the same as that of `better-auth`, also when you update, or TypeScript finds errors all over your sign-in.

1. Add the two sign-in plugins to your auth declaration:

   ```ts
   import { jwt } from "better-auth/plugins";
   import { mcpProvider } from "@shivaedev/mcp/server/adapters/betterAuth.ts";

   export const AppAuth = defineAuth({ defaultRole: "member", options: { plugins: [jwt(), mcpProvider()] }, roles: AppAccess });
   ```

   Keep what the declaration has already, other plugins too. **Leave `oauthProviderClient()` out of your auth client**. With it, the right password is refused on the sign-in page once the client's request has expired.

2. Add the tables of the plugins with a [new migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later).

3. Build the endpoint in `src/server/web.ts`. It answers at `/mcp` under your `PUBLIC_URL`:

   ```ts
   import { betterAuthMcp } from "@shivaedev/mcp/server/adapters/betterAuth.ts";

   export const web = Effect.gen(function* () {
   	const mounted = yield* betterAuthMount(AppAuth, { emails: yield* AuthEmails.emails });
   	const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", version: "1" });
   	return {
   		assets: { root: "dist" },
   		routes: Layer.mergeAll(mounted.routes, mcp.routes),
   		services: mcp.grants,
   		sessions: mounted.sessions,
   	} satisfies WebOptions;
   });
   ```

   Rules that hold across your tools go into `instructions` beside `name`, such as `"Call list_notes before you change a note."`.

4. Let people see and disconnect their clients. Your app finds this registration by itself:

   ```ts
   // src/server/account/connectedClientsRegistration.ts
   import { ConnectedClients } from "@shivaedev/identity/ConnectedClients.ts";
   import type { AppModule } from "@shivaedev/server/AppModule.ts";

   export const connectedClientsRegistration = { module: ConnectedClients } satisfies AppModule;
   ```

5. Add the page that asks the person, at `/consent`, and the one that shows the programs they connected, at `/connected-apps`. An app whose screens are React [adds them to its modules](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/react.md).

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

   **The lines of `can` are what the person reads just before they allow it.** Write one short line for each kind of thing your tools read or change, in the person's words, and update them when you add tools.

   Link to `/connected-apps` from your menu. It shows the address that people add to their client, such as `https://app.example.com/mcp`. To have it in a page of your own, draw `ConnectedPrograms(h)` from `@shivaedev/mcp/client/ui/ConnectedPrograms.ts` there.

A new password, a ban or the deletion of an account ends all clients of that person, without any code of yours.

A script or a scheduled job cannot sign in. [A personal token](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/personal-tokens.md) lets it in instead.

## Write a tool

A tool takes `parameters`, and says in `failure` what can go wrong:

```ts
const ReadNote = Tool.make("read_note", {
	description: "Read one note of the connected person. Its id comes from list_notes.",
	failure: Schema.Union([NotFound, ServiceUnavailable, InternalServerError]),
	parameters: Schema.Struct({ id: Schema.Int }),
	success: Schema.Struct({ title: Schema.String }),
})
	.annotate(Tool.Title, "Read a note")
	.annotate(Tool.Readonly, true);
```

Its handler may use any service of your host, and the person who calls. The client gets the message of a failure that is in `failure`, such as `Note not found`. Any other failure becomes the general words of your app, and its cause stays in your log.

One person may connect several programs. A tool reads which of them calls from `CallingProgram`:

```ts
import { CallingProgram } from "@shivaedev/mcp/CallingProgram.ts";

const { id, name } = yield* CallingProgram; // { id: "k3v…", name: "Claude" }
```

It is the program as the person's own lists name it: a connected one under its `clientId`, a personal token under the token's `id`. The `id` stays the same from call to call, so you can store it beside what the program made. **A program chooses its own name**, and `name` is `null` when it chose none, so show the name and never decide by it. The same program connected twice may count as two.

Make `success` a `Schema.Struct`, even for a single text, so that the client receives data and not only prose.

When a page of your app does the same as the tool, let both call one function. A check that only the page makes does not protect the tool.

Annotations such as `Tool.Readonly` and `Tool.Destructive` tell the client how careful to be, and it may ask the person before a tool that is not read-only. They are only hints and protect nothing.

A tool can ask the person for more before it acts, by failing with Effect's `McpSchema.InputRequired`. **The answer and the `requestState` that come back are unsigned, so check them like any other input**, and check again what the person may do.

## Give a tool to some people only

Put it in an audience with a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/access#readme):

```ts
audiences: [{ tools: noteTools }, { permission: ReadStatistics, tools: statisticsTools }],
```

Everybody who is signed in gets the first tools. The others are there only for people whose role grants `ReadStatistics`: for everybody else the client neither lists them nor can call them by name.

Tools that read the errors and failed jobs of your app, for its admins, [are ready](https://github.com/ShivaeDev/platform/tree/main/packages/admin#let-an-assistant-read-errors-and-failed-jobs).

## When a client cannot connect

A `401` means that the person has to sign in again. When one part of the token is wrong, the log names it, as in `MCP access token has a missing or invalid aud claim`. `aud` or `iss` there nearly always means that `PUBLIC_URL` is not the address that people use.

## Test it

In a story, `aiClient` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme) is Claude, connected as a person. Nobody has to sign in. Give it your list of audiences and the person's `SessionUser`, with `providerAccounts: [{ providerId: "github", accountId: "1001" }]` if a tool asks for their accounts:

```ts
import { aiClient } from "@shivaedev/test-kits/mcp/aiClient.ts";

const { user: ada } = yield* host.signedIn("ada", { role: "owner" });
const claude = yield* aiClient(audiences, ada);

yield* claude.tools(); // ["list_notes", "read_note"]
yield* claude.calls("read_note", { id: 7 }); // { answer: { title: "Milk" } }
yield* claude.calls("read_note", { id: 8 }); // { refused: "Note not found" }
```

A third argument is the program that calls, such as `{ id: "evening", name: "Evening" }`. Without it, that is Claude.

When a tool breaks, `cause` beside `refused` says why, which a real client is never told. Your tools take their services from the running app: end the verb that calls them with `Effect.provide(host.context)`.

When the story is about the connection, such as your consent page or the list of connected programs, start [your app](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/README.md#the-running-app) and let a signed-in person connect Claude for real. Without `behindProxy` every call is `MCP HTTP status 401`, because the address of your endpoint is not the one the story uses:

```ts
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { assistantAsks, connectedAssistant } from "@shivaedev/test-kits/mcp/assistant.ts";

const host = yield* startedHost(app, web, { behindProxy: true });
const ada = yield* host.signedIn("ada");

const { page } = yield* assistantAsks(ada); // the path of your consent page, with Claude's request in it

const claude = yield* connectedAssistant(host.baseUrl, ada); // Ada has allowed it
yield* claude.calls("read_note", { id: 7 }); // { answer: { title: "Milk" } }
```

`claude.clientId` is what your app disconnects. After that, every call is `{ refused: "MCP HTTP status 401" }`.
