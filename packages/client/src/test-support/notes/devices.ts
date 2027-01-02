import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect, Layer, Stream } from "effect";
import * as Socket from "effect/socket/Socket";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { nameForStory } from "#test/notes/nameForStory.ts";
import type { Host } from "#test/notes/openHost.ts";
import { INSTALLED_APP, type Person } from "#test/notes/people.ts";

type Visitor = Effect.Success<ReturnType<typeof httpVisitor>>;

const visitorFetch = Effect.fnUntraced(function* (host: Host, visitor: Visitor) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	return yield* domFetch(host.url, { fetch: (input, init) => send(visitor.request(input.toString(), init)), location: window.location });
});

// The app opens its own socket, and the device shows on it what a browser would: where the page is from and who is signed in at that moment.
const connects = Effect.fnUntraced(function* (address: string, visitor: Visitor, shown: Readonly<Record<string, string>>) {
	const now = Effect.runSyncWith(yield* Effect.context());
	const { host, origin } = new URL(address);
	const webSocketConstructor = Layer.effect(
		Socket.WebSocketConstructor,
		Effect.map(Socket.WebSocketConstructor, (open) => (url: string) => {
			const cookie = now(visitor.cookies())
				.map(({ name, value }) => `${name}=${value}`)
				.join("; ");
			return open(url, { headers: { cookie, origin, "x-forwarded-host": host, "x-forwarded-proto": "http", ...shown } });
		}),
	).pipe(Layer.provide(layerWebSocketConstructor));
	return { url: `${address}/rpc`, webSocketConstructor };
});

export const browserDevice = Effect.fnUntraced(function* (host: Host) {
	const line = yield* forwardingProxy(host.url);
	const visitor = yield* httpVisitor(line.url);
	const fetch = yield* visitorFetch(host, visitor);
	const { pending } = yield* visitorFetch(host, visitor);
	return { fetch, line, socket: yield* connects(line.url, visitor, {}), transport: pending, visitor };
});

// The app out of a store: its page comes from the phone, so it holds no cookie of the host and shows its stored credential instead.
export const installedDevice = Effect.fnUntraced(function* (host: Host, person: Person) {
	const credential = host.people.signsIn(person).value;
	const line = yield* forwardingProxy(host.url);
	const headers = { authorization: `Bearer ${credential}`, origin: INSTALLED_APP };
	const visitor = yield* httpVisitor(line.url, { headers });
	const fetch = yield* visitorFetch(host, visitor);
	const reports = yield* domFetch(host.url);
	yield* nameForStory({ bearerToken: Effect.succeed(credential), origin: host.url });
	window.location.href = INSTALLED_APP;
	const socket = { ...(yield* connects(line.url, visitor, { origin: INSTALLED_APP })), bearerToken: Effect.succeed(credential) };
	return { fetch, line, socket, transport: Stream.zipLatestWith(fetch.pending, reports.pending, (app, page) => app || page), visitor };
});

export type Device = Effect.Success<ReturnType<typeof browserDevice>>;
