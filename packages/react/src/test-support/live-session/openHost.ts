import { Clock, Effect, Layer, ManagedRuntime, Option, Stream } from "effect";
import { Cookies, type Headers, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { invalidationKeys } from "@shivaedev/changes/keys.ts";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { makeLiveServer } from "@shivaedev/contract/makeLiveServer.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { resolveChanges } from "@shivaedev/identity/server/resolveChanges.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { rerunQuery } from "@shivaedev/server/rerunQuery.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Notes, notes, ReadAccess } from "#test/live-session/notes.ts";

export async function openHost(clock: Clock.Clock) {
	const state: { active: string[]; allowed: boolean; lookups: number; reads: number; session: string | undefined; title: string } = {
		active: [],
		allowed: true,
		lookups: 0,
		reads: 0,
		session: "alice",
		title: "First",
	};
	const tokens = new Map([
		["Bearer alice-token", "alice"],
		["Bearer bob-token", "bob"],
	]);
	function resolveSession(headers: Headers.Headers) {
		return Effect.sync(() => {
			state.lookups += 1;
			const cookie = Cookies.parseHeader(headers.cookie ?? "")["live-session"];
			const credential = headers.authorization ?? (cookie === undefined ? undefined : `Bearer ${cookie}`);
			const account = credential === undefined ? state.session : tokens.get(credential);
			return Option.map(Option.fromUndefinedOr(account), (id) => ({ user: { id } }));
		});
	}
	function connected(id: string) {
		return Effect.acquireRelease(
			Effect.sync(() => {
				state.active.push(id);
			}),
			() =>
				Effect.sync(() => {
					state.active.splice(state.active.indexOf(id), 1);
				}),
		);
	}
	const rpc = Notes.requests.get("liveSession.$changes");
	if (rpc === undefined) {
		throw new Error("Missing liveSession.$changes");
	}

	const application = rpcHandlers(Notes.application, {
		"liveSession.get": () =>
			Effect.map(Identity, ({ id }) => {
				state.reads += 1;
				return id === "bob" ? "Bob note" : state.title;
			}),
	});
	const changes = changesHandlerLayer(Notes, () =>
		Effect.map(
			makeLiveServer,
			(live) =>
				({ queries }, options) =>
					Stream.unwrap(
						Effect.gen(function* () {
							const { id } = yield* Identity;
							yield* connected(id);
							const subscription = yield* resolveChanges(rpc, queries);
							return live.subscribe(subscription, rerunQuery(Notes.application, options));
						}),
					),
		),
	);
	const handlers = Layer.merge(application, changes.pipe(Layer.provide(application)));
	const runtime = ManagedRuntime.make(
		appHost({
			config: { port: 0 },
			group: Notes,
			handlers,
			services: Layer.merge(
				Reactivity.layer,
				Layer.succeed(ReadAccess, () => state.allowed),
			),
			sessions: Layer.succeed(SessionPolicy, {
				origin: () => true,
				provider: { get: resolveSession },
				streamRevalidationInterval: "100 millis",
			}),
		}).pipe(Layer.provide(Layer.succeed(Clock.Clock, clock))),
	);
	try {
		const server = await runtime.runPromise(HttpServer.HttpServer);
		if (!NetAddress.isInetAddress(server.address)) {
			throw new Error("Expected a TCP host");
		}
		return {
			close: () => runtime.dispose(),
			rename: (title: string) => {
				state.title = title;
				return runtime.runPromise(Reactivity.invalidate(invalidationKeys([notes.item(0)])));
			},
			state,
			url: `http://127.0.0.1:${server.address.port}/rpc`,
		};
	} catch (error) {
		await runtime.dispose();
		throw error;
	}
}
