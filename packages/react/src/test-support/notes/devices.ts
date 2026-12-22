import { Effect, Stream } from "effect";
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
	return { fetch: yield* visitorFetch(host, visitor), line, transport: fetch.pending, visitor };
});

// The app out of a store: its page comes from the phone, so it holds no cookie of the host and shows its stored credential instead.
export const installedDevice = Effect.fnUntraced(function* (host: Host, person: Person) {
	const credential = host.people.signsIn(person).value;
	const reports = domFetch(host.url);
	const line = yield* forwardingProxy(host.url);
	const visitor = yield* httpVisitor(line.url, { headers: { authorization: `Bearer ${credential}`, origin: INSTALLED_APP } });
	const fetch = yield* visitorFetch(host, visitor);
	yield* reportsWith(host, reports);
	yield* nameForStory({ bearerToken: Effect.succeed(credential), origin: host.url });
	window.location.href = INSTALLED_APP;
	return { fetch, line, transport: Stream.zipLatestWith(fetch.pending, reports.pending, (app, page) => app || page), visitor };
});

export type Device = Effect.Success<ReturnType<typeof browserDevice>>;
