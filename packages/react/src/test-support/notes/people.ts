import { Effect, Layer, Option, Schema } from "effect";
import { Cookies, type Headers, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

export type Person = "alice" | "bob";

const SESSION = "session";
const SignIn = Schema.Struct({ name: Schema.Literals(["alice", "bob"]) });

// Who is signed in where. Identity owns how a person proves who they are; here a name is enough.
export function people() {
	const sessions = new Map<string, Person>();
	let signIns = 0;
	function signsIn(name: Person) {
		signIns += 1;
		const session = `${name}-${signIns}`;
		sessions.set(session, name);
		return { name: SESSION, value: session };
	}
	function current(headers: Headers.Headers) {
		const name = sessions.get(Cookies.parseHeader(headers.cookie ?? "")[SESSION] ?? "");
		return Option.map(Option.fromUndefinedOr(name), (id) => ({ user: { id, permissions: [] } }));
	}
	const routes = Layer.mergeAll(
		HttpRouter.add(
			"GET",
			"/session",
			Effect.map(HttpServerRequest.HttpServerRequest, ({ headers }) => HttpServerResponse.jsonUnsafe(Option.getOrNull(current(headers)))),
		),
		HttpRouter.add(
			"POST",
			"/sign-in",
			Effect.map(Effect.orDie(HttpServerRequest.schemaBodyJson(SignIn)), ({ name }) => {
				const cookie = signsIn(name);
				return HttpServerResponse.setCookieUnsafe(HttpServerResponse.empty(), cookie.name, cookie.value, { httpOnly: true, path: "/" });
			}),
		),
		HttpRouter.add(
			"POST",
			"/sign-out",
			Effect.map(HttpServerRequest.HttpServerRequest, ({ headers }) => {
				sessions.delete(Cookies.parseHeader(headers.cookie ?? "")[SESSION] ?? "");
				return HttpServerResponse.expireCookieUnsafe(HttpServerResponse.empty(), SESSION, { path: "/" });
			}),
		),
	);
	return {
		policy: Layer.succeed(SessionPolicy, { origin: () => true, provider: { get: (headers) => Effect.sync(() => current(headers)) } }),
		routes,
		signsIn,
	};
}
