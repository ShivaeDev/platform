import * as NodeWs from "@effect/platform-node/NodeWS";
import { Clock, type Context, Deferred, Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { Accounts, Notes, Theme, Unguarded, Visits } from "#test/notes-app/contracts.ts";
import { PHONE_ORIGIN } from "#test/notes-app/host.ts";
import { Coaching } from "#test/notes-app/journal.ts";
import { Published } from "#test/notes-app/published.ts";
import { StatisticsPage } from "#test/notes-app/statistics.ts";
import { wordsShown } from "#test/notes-app/wordsShown.ts";

// A browser posts or opens a socket with its cookie; the phone's shell sends its credential as the socket's first frame.
export type Door = "post" | "socket" | "phone";

const contracts = {
	accounts: Accounts,
	coaching: Coaching,
	notes: Notes,
	published: Published,
	statistics: StatisticsPage.contract,
	theme: Theme,
	unguarded: Unguarded,
	version: HostVersion,
	visits: Visits,
};

function cookieOf(device: string | undefined): Readonly<Record<string, string>> {
	return device === undefined ? {} : { cookie: `session=${encodeURIComponent(device)}` };
}

function posted(url: string, headers: Readonly<Record<string, string>>) {
	return RpcClient.layerProtocolHttp({
		transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeaders(headers)),
		url,
	}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
}

export const openPage = Effect.fnUntraced(function* (url: string, device: string | undefined, door: Door) {
	const closed = yield* Deferred.make<string>();
	const reopened = yield* Deferred.make<void>();
	const sockets: number[] = [];
	const webSocketConstructor = Layer.succeed(Socket.WebSocketConstructor, (address) => {
		sockets.push(Effect.runSync(Clock.currentTimeMillis));
		if (sockets.length === 2) {
			Effect.runSync(Deferred.succeed(reopened, undefined));
		}
		const socket = new NodeWs.WebSocket(address, {
			headers: door === "phone" ? { origin: PHONE_ORIGIN } : { ...cookieOf(device), origin: new URL(url).origin },
		});
		socket.addEventListener("close", ({ code, reason }) => Effect.runSync(Deferred.succeed(closed, `closed with ${code}: ${reason}`)));
		return socket;
	});
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const doors: Record<Door, ClientOptions> = {
		phone: { bearerToken: Effect.succeed(encodeURIComponent(device ?? "nobody")), webSocketConstructor },
		post: { protocol: posted(`${url}/rpc`, cookieOf(device)) },
		socket: { webSocketConstructor },
	};
	const made = makeClient(contracts, { ...doors[door], registry, runtime: Atom.context(), url: `${url}/rpc` });
	const visiting = Atom.map(made.api.visits[LiveConnection].status, ({ connection }) => connection);
	yield* Effect.sync(() => registry.mount(visiting));
	const { identity } = made.api.theme[LiveConnection];
	if (identity !== undefined) {
		registry.set(identity, device ?? "nobody");
	}
	function run<A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof made.Client> | Reactivity.Reactivity>) {
		return AtomRegistry.getResult(registry, made.runtime.atom(effect).pipe(Atom.setIdleTTL(0)));
	}
	const shown = new Map<string, string[]>();
	return {
		api: made.api,
		// Every call of a page goes over the socket that carries its live views.
		call: <A, E>(use: (client: typeof made.Client.Service) => Effect.Effect<A, E>) => run(Effect.flatMap(made.Client, use)),
		closed: Deferred.await(closed),
		connection: () => registry.get(visiting),
		reopened: Effect.map(Deferred.await(reopened), () => sockets[1] ?? 0),
		run,
		shown: (name: string) => [...(shown.get(name) ?? [])],
		sockets,
		sync: run(made.sync),
		untilEnded: <E>(name: string, view: Atom.Atom<AsyncResult.AsyncResult<string, E>>) =>
			until(AtomRegistry.toStream(registry, view), AsyncResult.isFailure, { name: `${name} ended` }).pipe(
				Effect.andThen(Effect.sync(() => [...(shown.get(name) ?? [])])),
			),
		watch: <E>(name: string, view: Atom.Atom<AsyncResult.AsyncResult<string, E>>) =>
			Effect.gen(function* () {
				const seen: string[] = [];
				shown.set(name, seen);
				yield* recordWords(registry, view, seen);
				yield* until(AtomRegistry.toStream(registry, view), (result) => shownWords(result) !== undefined, { name: `${name} answered` });
			}),
	};
});

export type Page = Effect.Success<ReturnType<typeof openPage>>;

function recordWords(registry: AtomRegistry.AtomRegistry, view: Atom.Atom<AsyncResult.AsyncResult<string, unknown>>, seen: string[]) {
	function record(result: AsyncResult.AsyncResult<string, unknown>) {
		const words = shownWords(result);
		if (words !== undefined && words !== seen.at(-1)) {
			seen.push(words);
		}
	}
	return Effect.acquireRelease(
		Effect.sync(() => registry.subscribe(view, record, { immediate: true })),
		(stop) => Effect.sync(stop),
	);
}

function shownWords(result: AsyncResult.AsyncResult<string, unknown>) {
	if (AsyncResult.isInitial(result) || result.waiting) {
		return undefined;
	}
	return AsyncResult.isSuccess(result)
		? result.value
		: `failed with ${wordsShown(result.cause.reasons.find((reason) => reason._tag === "Fail")?.error)}`;
}
