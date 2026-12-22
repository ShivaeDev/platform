import { Effect, Exit, Schema, Scope } from "effect";
import * as TestClock from "effect/testing/TestClock";
import type { DomCookie } from "#server/adapters/seedCookies.ts";
import { type HttpVisitorOptions, httpVisitor, type VisitorRequest } from "#server/httpVisitor.ts";
import { storyKit } from "#server/storyKit.ts";
import { visitorHost } from "#test/visitorHost.ts";

const HostReadout = Schema.Struct({
	body: Schema.String,
	cookies: Schema.String,
	forwardedFor: Schema.String,
	forwardedHost: Schema.String,
	host: Schema.String,
	method: Schema.String,
	origin: Schema.String,
	path: Schema.String,
	realIp: Schema.String,
	scheme: Schema.String,
	served: Schema.String,
});

export const visitorApp = storyKit({
	*create() {
		const host = yield* Scope.fork(yield* Scope.Scope);
		const upstream = yield* visitorHost().pipe(Effect.provideService(Scope.Scope, host));
		return { host: { scope: host, upstream }, visitors: new Map<string, Effect.Success<ReturnType<typeof httpVisitor>>>() };
	},
	name: "HTTP visitor",
	stages: ["visitors"],
	verbs: (engine, story) => ({
		as: (name: string) => {
			const client = engine.visitors.get(name);
			if (client === undefined) {
				throw new Error(`No HTTP visitor named ${name}.\nhelp: Open the visitor in a story trait before using as(name).`);
			}
			return {
				asks: (path = "/echo", init: VisitorRequest = {}) => {
					story.tell(`${name} sends ${init.method ?? "GET"} ${path}`);
					return client.request(path, init).pipe(
						Effect.flatMap((response) => Effect.promise(() => response.json())),
						Effect.flatMap(Schema.decodeUnknownEffect(HostReadout)),
					);
				},
				cookies: () => {
					story.tell(`${name}'s cookies are read`);
					return client.cookies();
				},
				receivesCookies: (cookies: readonly string[], path = "/cookies") => {
					story.tell(`${name} receives cookies from ${path}`);
					return client.request(path, { body: JSON.stringify(cookies), method: "POST" }).pipe(
						Effect.flatMap((response) => Effect.promise(() => response.text())),
						Effect.asVoid,
					);
				},
				visitsRedirect: () => {
					story.tell(`${name} visits a redirect`);
					return client.request("/redirect").pipe(Effect.map((response) => `HTTP ${response.status} to ${response.headers.get("location")}`));
				},
			};
		},
		hostRestartsOnAnotherPort: Effect.fnUntraced(function* () {
			story.tell("the host stops and starts again on a new port, and every visitor follows it");
			yield* Scope.close(engine.host.scope, Exit.void);
			const scope = yield* Scope.fork(yield* Scope.Scope);
			const upstream = yield* visitorHost("restart").pipe(Effect.provideService(Scope.Scope, scope));
			engine.host = { scope, upstream };
			for (const client of engine.visitors.values()) {
				yield* client.follow(upstream);
			}
		}),
		pageReplacesFetch: () => {
			story.tell("a page replaces the global fetch with its own");
			return Effect.acquireRelease(
				Effect.sync(() => {
					const previous = globalThis.fetch;
					globalThis.fetch = () => Promise.reject(new Error("The visitor sent its request through the page"));
					return previous;
				}),
				(previous) =>
					Effect.sync(() => {
						globalThis.fetch = previous;
					}),
			);
		},
		timePasses: (seconds: number) => {
			story.tell(`${seconds} seconds pass`);
			return TestClock.adjust(seconds * 1000);
		},
	}),
});

export function visitor(name: string, options: HttpVisitorOptions = { baseUrl: "https://app.example" }) {
	return visitorApp.trait("visitors", `${name} visits the app`, function* ({ host, visitors }) {
		visitors.set(name, yield* httpVisitor(host.upstream, options));
	});
}

export function seeded(name: string, cookies: readonly DomCookie[]) {
	return visitorApp.trait(
		"visitors",
		`${name} holds ${cookies.map((cookie) => cookie.name).join(", ")} without having visited`,
		function* ({ visitors }) {
			const client = visitors.get(name);
			if (client === undefined) {
				return yield* Effect.die(`No HTTP visitor named ${name}.\nhelp: Open the visitor with visitor("${name}") before seeding its cookies.`);
			}
			yield* client.seedCookies(cookies);
		},
	);
}
