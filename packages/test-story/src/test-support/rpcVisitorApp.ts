import { type Cause, Effect, Layer, Queue, Stream } from "effect";
import { RpcClient } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import * as TestClock from "effect/testing/TestClock";
import { browserReads } from "#server/browserReads.ts";
import { type HttpVisitorOptions, httpVisitor } from "#server/httpVisitor.ts";
import { storyKit } from "#server/storyKit.ts";
import { rpcVisitorHost, Visits } from "#test/rpcVisitorHost.ts";

export const rpcVisitorApp = storyKit({
	*create() {
		const upstream = yield* rpcVisitorHost();
		return {
			pages: new Map<string, Queue.Dequeue<string, RpcClientError | Cause.Done>>(),
			upstream,
			visitors: new Map<string, Effect.Success<ReturnType<typeof httpVisitor>>>(),
		};
	},
	name: "HTTP visitor RPC",
	stages: ["visitors"],
	verbs: ({ pages, visitors }, story) => ({
		as: (name: string) => {
			const client = visitors.get(name);
			if (client === undefined) {
				throw new Error(`No HTTP visitor named ${name}.\nhelp: Open the visitor in a story trait before using as(name).`);
			}
			return {
				announces: (change: string) => {
					story.tell(`${name} announces ${JSON.stringify(change)} at /announce`);
					return client.request("/announce", { body: change, method: "POST" }).pipe(Effect.asVoid);
				},
				asksWhoCalls: () => {
					story.tell(`${name} calls whoCalls over WebSocket RPC`);
					return client.rpc(Visits).pipe(Effect.flatMap((rpc) => rpc.whoCalls()));
				},
				asksWhoCallsFromPage: () => {
					story.tell(`${name}'s page client calls whoCalls over the visitor's protocol, observed by browserReads`);
					return Effect.gen(function* () {
						const observed = yield* browserReads({ contracts: [], protocol: client.protocol });
						const rpc = yield* RpcClient.make(Visits).pipe(Effect.provideContext(yield* Layer.build(observed.protocol(undefined))));
						return yield* rpc.whoCalls();
					});
				},
				hearsNextChange: () => {
					story.tell(`${name}'s open page hears the next change`);
					const heard = pages.get(name);
					return heard === undefined
						? Effect.die(`${name} has no open page.\nhelp: Call as(name).keepsPageOpen() before waiting for a change.`)
						: Queue.take(heard);
				},
				keepsPageOpen: () => {
					story.tell(`${name} keeps a page open that listens for changes over WebSocket RPC`);
					return Effect.gen(function* () {
						const rpc = yield* client.rpc(Visits);
						const heard = yield* Stream.toQueue(rpc.changes(), { capacity: "unbounded" });
						yield* Queue.take(heard);
						pages.set(name, heard);
					});
				},
				receivesCookies: (cookies: readonly string[]) => {
					story.tell(`${name} receives cookies from /cookies`);
					return client.request("/cookies", { body: JSON.stringify(cookies), method: "POST" }).pipe(Effect.asVoid);
				},
			};
		},
		timePasses: (interval: `${number} seconds`) => {
			story.tell(`${interval} pass on the story clock`);
			return TestClock.adjust(interval);
		},
	}),
});

export function rpcVisitor(name: string, options: HttpVisitorOptions = { baseUrl: "https://app.example" }) {
	return rpcVisitorApp.trait("visitors", `${name} visits the app`, function* ({ upstream, visitors }) {
		visitors.set(name, yield* httpVisitor(upstream, options));
	});
}
