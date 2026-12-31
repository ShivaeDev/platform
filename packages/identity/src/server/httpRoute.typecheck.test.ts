import { Effect, Layer, Option, Schema } from "effect";
import { AgUiServer, Tool, Toolkit } from "effect/ai";
import { HttpServerResponse } from "effect/http";
import { agentRoute } from "@shivaedev/http/server/agentRoute.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { OptionalIdentity, SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { httpRoute } from "#server/httpRoute.ts";

const hello = Effect.map(SessionUser, ({ name }) => HttpServerResponse.text(name));
const perhaps = Effect.map(OptionalIdentity, (identity) => HttpServerResponse.text(String(Option.isSome(identity))));

// @ts-expect-error A route says who may call it.
const silent = httpRoute("GET", "/hello", hello);
// @ts-expect-error A misspelled word lets nobody guess who gets in.
const typo = httpRoute("GET", "/hello", "signed-in", hello);
// @ts-expect-error The word of another library is none here.
const otherWord = httpRoute("GET", "/hello", "everybody", HttpServerResponse.text("hello"));
// @ts-expect-error A stranger has no SessionUser.
const unknownCaller = httpRoute("GET", "/hello", "anybody", hello);
// @ts-expect-error No route gives OptionalIdentity, whoever may call it.
const perhapsSignedIn = [httpRoute("GET", "/a", "anybody", perhaps), httpRoute("GET", "/b", "signedIn", perhaps)];
// @ts-expect-error The tag of an operation guards no route.
const operationWord = httpRoute("GET", "/hello", AuthenticatedUser, hello);
// @ts-expect-error A permission is given by its declaration, so a misspelled one does not compile.
const permissionName = httpRoute("GET", "/hello", "notes.read", hello);
// @ts-expect-error A link from another site carries the cookie, so a route that changes something must not answer GET as well.
const everyMethod = httpRoute("*", "/hello", "signedIn", hello);
const agent = AgUiServer.agent({ toolkit: Toolkit.make(Tool.make("whoAsks", { dependencies: [SessionUser], success: Schema.String })) });
// @ts-expect-error A stranger has no SessionUser for a tool of an agent either.
const unknownAsker = httpRoute("POST", "/agent", "anybody", agentRoute(agent));
function either(who: "anybody" | "signedIn") {
	// @ts-expect-error A route that might be for anybody cannot read its caller.
	return httpRoute("GET", "/hello", who, hello);
}
const nativeHandlers = [
	httpRoute("GET", "/a", "anybody", HttpServerResponse.text("a")),
	httpRoute("GET", "/b", "anybody", ({ url }) => Effect.succeed(HttpServerResponse.text(url))),
	httpRoute("GET", "/c", "signedIn", () => hello),
	httpRoute("POST", "/agent", "signedIn", agentRoute(agent)),
];

const open = webHost({ database: {} }, Effect.succeed({ routes: httpRoute("GET", "/open", "anybody", HttpServerResponse.text("open")) }));
const starts: Effect.Effect<never, unknown> = Layer.launch(open);
const withoutSessions = webHost({ database: {} }, Effect.succeed({ routes: httpRoute("GET", "/hello", "signedIn", hello) }));
// @ts-expect-error An app without sessions has nobody who is signed in.
const lacksSessions: Effect.Effect<never, unknown> = Layer.launch(withoutSessions);
void [
	silent,
	typo,
	unknownCaller,
	perhapsSignedIn,
	operationWord,
	permissionName,
	everyMethod,
	unknownAsker,
	either,
	nativeHandlers,
	starts,
	lacksSessions,
];
