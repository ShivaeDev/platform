import { Clock, Effect, Layer, Option, Schema } from "effect";
import { Cookies, type Headers, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { permission } from "@shivaedev/access/permission.ts";
import { declaredNativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AccountCall, StoreFaults } from "#test/notes/storeFaults.ts";

export type Person = "alice" | "bob";

export const ReadEverything = permission("notes.readEverything");
export const INSTALLED_APP = "https://localhost";
const SESSION = "session";
const HOUR = 3_600_000;
const SignIn = Schema.Struct({ name: Schema.String });

interface Session {
	readonly expiresAt: Date;
	readonly person: Person;
}

function isPerson(name: string): name is Person {
	return name === "alice" || name === "bob";
}

function keeps(session: string) {
	return HttpServerResponse.setCookieUnsafe(HttpServerResponse.empty(), SESSION, session, { httpOnly: true, path: "/" });
}

// Who is signed in where. Identity owns how a person proves who they are; here a name is enough.
export const people = Effect.fnUntraced(function* ({ through }: StoreFaults) {
	const clock = yield* Clock.Clock;
	const admins = new Set<Person>();
	const sessions = new Map<string, Session>();
	const asked: AccountCall[] = [];
	let doubted: Person | undefined;
	let signIns = 0;
	function signsIn(person: Person) {
		signIns += 1;
		const session = `${person}-${signIns}`;
		sessions.set(session, { expiresAt: new Date(clock.currentTimeMillisUnsafe() + HOUR), person });
		return { name: SESSION, value: session };
	}
	function tokenOf({ authorization, cookie }: Headers.Headers) {
		return authorization?.replace("Bearer ", "") ?? Cookies.parseHeader(cookie ?? "")[SESSION] ?? "";
	}
	function current(headers: Headers.Headers) {
		const id = tokenOf(headers);
		return Option.map(Option.fromUndefinedOr(sessions.get(id)), ({ expiresAt, person }) => ({
			session: { expiresAt, id: id.replace("-", " session ") },
			user: { id: person, permissions: admins.has(person) ? [ReadEverything] : [] },
		}));
	}
	function endsSessions(person: Person) {
		for (const [id, session] of sessions) {
			if (session.person === person) {
				sessions.delete(id);
			}
		}
	}
	function answers(call: AccountCall, answer: (headers: Headers.Headers) => HttpServerResponse.HttpServerResponse) {
		return Effect.flatMap(HttpServerRequest.HttpServerRequest, ({ headers }) => {
			asked.push(call);
			return Effect.orElseSucceed(
				through(
					call,
					Effect.sync(() => answer(headers)),
				),
				() => HttpServerResponse.empty({ status: 503 }),
			);
		});
	}
	const nativeOrigins = yield* declaredNativeOrigins([INSTALLED_APP]);
	const routes = Layer.mergeAll(
		HttpRouter.add(
			"GET",
			"/session",
			answers("session", (headers) => HttpServerResponse.jsonUnsafe(Option.getOrNull(current(headers)))),
		),
		HttpRouter.add(
			"POST",
			"/sign-in",
			Effect.map(Effect.orDie(HttpServerRequest.schemaBodyJson(SignIn)), ({ name }) =>
				isPerson(name) ? keeps(signsIn(name).value) : HttpServerResponse.text(`We do not know ${name}.`, { status: 401 }),
			),
		),
		HttpRouter.add(
			"POST",
			"/sign-out",
			answers("sign-out", (headers) => {
				sessions.delete(tokenOf(headers));
				return HttpServerResponse.expireCookieUnsafe(HttpServerResponse.empty(), SESSION, { path: "/" });
			}),
		),
		HttpRouter.add(
			"POST",
			"/delete-account",
			answers("delete-account", (headers) => {
				Option.map(current(headers), ({ user }) => endsSessions(user.id));
				return HttpServerResponse.empty();
			}),
		),
	);
	return {
		doubts: (person: Person | undefined) => {
			doubted = person;
		},
		endsSessions,
		makesAdmin: (person: Person, admin: boolean) => (admin ? admins.add(person) : admins.delete(person)),
		policy: Layer.succeed(SessionPolicy, {
			nativeOrigins,
			origin: () => true,
			provider: { get: (headers) => Effect.sync(() => Option.filter(current(headers), ({ user }) => user.id !== doubted)) },
		}),
		routes,
		signsIn,
		timesAsked: (call: AccountCall) => asked.filter((name) => name === call).length,
	};
});
