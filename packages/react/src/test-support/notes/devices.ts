import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect, Layer, Stream } from "effect";
import * as Socket from "effect/socket/Socket";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { nameForStory } from "#test/nameForStory.ts";
import type { Host } from "#test/notes/openHost.ts";
import { INSTALLED_APP, type Person } from "#test/notes/people.ts";

type Visitor = Effect.Success<ReturnType<typeof httpVisitor>>;
type PageFetch = ReturnType<typeof domFetch>;

const visitorFetch = Effect.fnUntraced(function* (host: Host, visitor: Visitor) {
	const send = Effect.runPromiseWith(yield* Effect.context());
	return domFetch(host.url, { fetch: (input, init) => send(visitor.request(input.toString(), init)), location: window.location });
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

// The framework reports the page's errors to the app's host with the page's own fetch. The kit's requests to other servers are not the page's.
function reportsWith(host: Host, fetch: PageFetch) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			const previous = globalThis.fetch;
			globalThis.fetch = (input, init) => {
				const address = input.toString();
				return address.startsWith("/") || address.startsWith(`${host.url}/`) ? fetch(input, init) : previous(input, init);
			};
			return previous;
		}),
		(previous) =>
			Effect.sync(() => {
				globalThis.fetch = previous;
			}),
	);
}

export const browserDevice = Effect.fnUntraced(function* (host: Host) {
	const line = yield* forwardingProxy(host.url);
	const visitor = yield* httpVisitor(line.url);
	const fetch = yield* visitorFetch(host, visitor);
	yield* reportsWith(host, fetch);
	return { fetch: yield* visitorFetch(host, visitor), line, socket: yield* connects(line.url, visitor, {}), transport: fetch.pending, visitor };
});

// The app out of a store: its page comes from the phone, so it holds no cookie of the host and shows its stored credential instead.
export const installedDevice = Effect.fnUntraced(function* (host: Host, person: Person) {
	const credential = host.people.signsIn(person).value;
	const reports = domFetch(host.url);
	const line = yield* forwardingProxy(host.url);
	const headers = { authorization: `Bearer ${credential}`, origin: INSTALLED_APP };
	const visitor = yield* httpVisitor(line.url, { headers });
	const fetch = yield* visitorFetch(host, visitor);
	yield* reportsWith(host, reports);
	yield* nameForStory({ bearerToken: Effect.succeed(credential), origin: host.url });
	window.location.href = INSTALLED_APP;
	const socket = yield* connects(line.url, visitor, headers);
	return { fetch, line, socket, transport: Stream.zipLatestWith(fetch.pending, reports.pending, (app, page) => app || page), visitor };
});

export type Device = Effect.Success<ReturnType<typeof browserDevice>>;
