# @shivaedev/mcp

Lets AI clients, such as Claude, work with your app. A person connects their client once and signs in. The client then uses the tools you give it, as that person and with that person's permissions.

```ts
import { Effect, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { toolHandlers } from "@shivaedev/mcp/toolHandlers.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

const ListNotes = Tool.make("list_notes", {
	description: "List the notes of the connected person, newest first.",
	success: Schema.Struct({ notes: Schema.Array(Schema.Struct({ id: Schema.Number, title: Schema.String })) }),
	failure: Schema.Union([ServiceUnavailable, InternalServerError]),
	dependencies: [SessionUser, NotesRepository],
}).annotate(Tool.Readonly, true);

export const NoteTools = Toolkit.make(ListNotes);

export const noteHandlers = toolHandlers(NoteTools, {
	list_notes: () =>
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

export const noteTools = McpServer.toolkit(NoteTools).pipe(Layer.provide(noteHandlers));
```

A client that Ada connected sees `list_notes`, and gets Ada's notes from it. The model reads the `description` to decide when to use a tool, so write there what a person would need to know.

Tools for one person's own computer need no app and no sign-in: [serve them from a local program](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/local-program.md).

## Add it to the app

Your app is also the place where people sign their client in. This needs [Better Auth on your app](https://github.com/ShivaeDev/platform/tree/main/packages/identity#add-sign-in-to-your-app) and one more library:

```sh
pnpm add @better-auth/oauth-provider
```

It has to be the same version as your `better-auth`, or TypeScript finds errors all over your sign-in. When they differ, write the version of `better-auth` for both in `pnpm-workspace.yaml` and run `pnpm install`.

1. Add the two sign-in plugins to your auth declaration. `resource` is the address of your endpoint, and `loginPage` is the sign-in page you have:

   ```ts
   import { jwt } from "better-auth/plugins";
   import { mcpProvider } from "@shivaedev/mcp/adapters/betterAuth.ts";
   import { AppAuth } from "#server/AppAuth.ts";

   export function mcpAuth(resource: string) {
   	const signIn = mcpProvider({
   		resource,
   		loginPage: "/sign-in",
   		consentPage: "/consent",
   		scopes: ["mcp", "offline_access"],
   		allowDynamicClientRegistration: true,
   		allowUnauthenticatedClientRegistration: true,
   	});
   	return { ...AppAuth, options: { ...AppAuth.options, plugins: [jwt(), signIn] } };
   }

   export const DeclaredAuth = mcpAuth("https://app.example.com/mcp");
   ```

   The two `allow` lines let a client that you have never heard of introduce itself. With `offline_access` it stays connected, and without it the person signs in again when the token expires. If `AppAuth` has plugins already, keep them in the list. `DeclaredAuth` is for step 2, where only the tables matter and any address will do.

2. Add the tables of the plugins with a [new migration](https://github.com/ShivaeDev/platform/tree/main/packages/identity#change-your-auth-options-later). For that, write `auth: DeclaredAuth` in your app's description. An app from create-app checks these tables in a story: write `personalData(DeclaredAuth)` in `src/test-support/accountData.ts` too.

   If people can [delete their account](https://github.com/ShivaeDev/platform/tree/main/packages/identity#build-the-account-pages), write `accountDeletion(mcpAuth("https://app.example.com/mcp"))` in place of `accountDeletion(AppAuth)`. Otherwise every deletion fails, because it finds tables about a person that it does not know.

3. In `src/server/web.ts`, mount `mcpAuth` in place of `AppAuth` and build the endpoint:

   ```ts
   import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
   import { betterAuthMcp } from "@shivaedev/mcp/adapters/betterAuth.ts";

   const { origin } = yield* publicOrigin;
   const resource = `${origin}/mcp`;
   const mounted = yield* betterAuthMount(mcpAuth(resource), { emails });
   const mcp = yield* betterAuthMcp({ audiences: [{ tools: noteTools }], mounted, name: "Notes", resource, version: "1" });
   ```

   Then return `Layer.mergeAll(mounted.routes, mcp.routes)` as the `routes` of the [web server](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app), and `Layer.succeed(SessionPolicy, mounted.sessions)` as its `sessions`, as before.

4. Make the page at `/consent`, for people who are signed in. It asks whether this client may act for them. The call goes in a file of its own, `src/client/adapters/answerConsent.ts`:

   ```ts
   import { oauthProviderClient } from "@better-auth/oauth-provider/client";
   import { createAuthClient } from "better-auth/react";
   import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";

   const client = createAuthClient({ plugins: [oauthProviderClient()] });

   export const answerConsent = authCall((answer: { readonly accept: boolean }, signal) => client.oauth2.consent(answer, { signal }));
   ```

   The page uses it:

   ```tsx
   import { authAction } from "@shivaedev/react/client/authAction.ts";
   import { useAction } from "@shivaedev/react/client/resultState.ts";
   import { answerConsent } from "#client/adapters/answerConsent.ts";

   const consent = authAction(answerConsent);

   export function ConsentPage() {
   	const answer = useAction(consent);
   	return (
   		<main>
   			<h1>Let this client use your notes?</h1>
   			<button disabled={answer.pending} onClick={() => answer.dispatch({ accept: true })} type="button">
   				Allow
   			</button>
   			<button disabled={answer.pending} onClick={() => answer.dispatch({ accept: false })} type="button">
   				Not now
   			</button>
   		</main>
   	);
   }
   ```

   Either answer takes the person back to their client. Your sign-in page needs `oauthProviderClient()` in its auth client too. It leads people who had to sign in first on to this page.

   Show who asks: `client.oauth2.publicClient({ query: { client_id } })` gives the name for the `client_id` in the page's address. The client chose that name itself, so also show the host of the `redirect_uri` beside it.

People now add `https://app.example.com/mcp` to their client, or `http://127.0.0.1:5173/mcp` while you develop.

**Clients that do not speak MCP `2026-07-28` cannot connect.** They get a `400`. Try the clients that your people use before you announce it.

A person can also [see their clients and disconnect one](https://github.com/ShivaeDev/platform/blob/main/packages/mcp/docs/disconnect.md), with a module that is ready and a page that you make.

## Write a tool

A tool takes `parameters`, may use any service of your host that it names in `dependencies`, and says in `failure` what can go wrong:

```ts
const ReadNote = Tool.make("read_note", {
	description: "Read one note of the connected person. Its id comes from list_notes.",
	parameters: Schema.Struct({ id: Schema.Number }),
	success: Schema.Struct({ title: Schema.String }),
	failure: Schema.Union([NotFound, ServiceUnavailable, InternalServerError]),
	dependencies: [SessionUser, NotesRepository],
}).annotate(Tool.Readonly, true);
```

| The handler                                  | The client gets                                               |
| -------------------------------------------- | ------------------------------------------------------------- |
| succeeds                                     | the result                                                    |
| is called with parameters that do not fit    | your Schema's message. The handler does not run.              |
| fails with something in `failure`            | its message, such as `Note not found`                         |
| cannot reach the database or another service | what `wording.unavailable` of your `appModules` says          |
| fails with anything else                     | what its `wording.message` says. The cause stays in your log. |

The last two need `ServiceUnavailable` and `InternalServerError` in every `failure`, and a tool without them does not compile. Make `success` a `Schema.Struct`, even for a single text, so that the client receives data and not only prose.

When a page of your app does the same as the tool, let both call one function. A check that only the page makes does not protect the tool.

Annotations tell the client how careful to be: `Tool.Readonly`, `Tool.Destructive`, `Tool.Idempotent` for a call that may be repeated, and `Tool.OpenWorld` for one that reaches outside your app. A client may ask the person before a tool that is not read-only. They are only hints and protect nothing.

A tool that uses a [service](https://github.com/ShivaeDev/platform/tree/main/packages/service#readme) built for each request gives its handler the service's Layer, and lists in `dependencies` what that Layer requires:

```ts
list_spaces: () => Spaces.use((spaces) => spaces.mine()).pipe(Effect.provide(Spaces.layer)),
```

A tool can ask the person for more before it acts, by failing with Effect's `McpSchema.InputRequired`. **The answer and the `requestState` that come back are unsigned, so check them like any other input**, and check again what the person may do.

## Give a tool to some people only

Put it in an audience with a [permission](https://github.com/ShivaeDev/platform/tree/main/packages/access#readme):

```ts
audiences: [{ tools: noteTools }, { permission: ReadStatistics, tools: statisticsTools }],
```

Everybody who is signed in gets the first tools. The others are there only for people whose role grants `ReadStatistics`: for everybody else the client neither lists them nor can call them by name. A new role counts from the next call, without connecting again.

A tool name may appear only once in an endpoint. Otherwise the app does not start, and says which two audiences have it.

## When a client cannot connect

| Status | What it means                                                                                                                                                                                                                            |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `401`  | The person has to sign in: the token is missing, wrong or expired, they were banned, or the client was disconnected. When one part of the token is wrong, the log names it, as in `MCP access token has a missing or invalid aud claim`. |
| `403`  | A web page called the endpoint. Only programs may.                                                                                                                                                                                       |
| `503`  | Your database could not say who this is. The client can try again without a new sign-in. The log has the cause.                                                                                                                          |

`iss` or `aud` in the log nearly always means that `PUBLIC_URL` is not the address that people use.

## Test it

In a story, `aiClient` from [`@shivaedev/test-kits`](https://github.com/ShivaeDev/platform/tree/main/packages/test-kits#readme) is Claude, connected as a person. Nobody has to sign in. Give it your list of audiences and the person's `SessionUser`:

```ts
import { aiClient } from "@shivaedev/test-kits/mcp/aiClient.ts";

const claude = yield* aiClient(audiences, ada);

yield* claude.tools(); // ["list_notes", "read_note"]
yield* claude.calls("read_note", { id: 7 }); // { answer: { title: "Milk" } }
yield* claude.calls("read_note", { id: 8 }); // { refused: "Note not found" }
```

The answers are what a real client gets, with one addition. When a tool breaks, a client is told only that something went wrong. Here `cause` beside `refused` says what it was, so a failed story shows it.

Your tools use the services of your story, such as its database. The package tests the sign-in itself.

## Install

An application on `@shivaedev/platform` already has it. A library adds it with:

```sh
pnpm add @shivaedev/mcp effect
```
