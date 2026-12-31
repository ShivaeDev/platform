import { layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { Clock, Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { makeClient } from "#makeClient.ts";
import { nameHost } from "#namedHost.ts";
import { SocketClock } from "#SocketClock.ts";
import { Journal } from "#test/journal/Journal.ts";
import { hostOf } from "#test/notes/host.ts";
import type { NotesApp } from "#test/notes/story.ts";

export interface BundledPage {
	readonly bearerToken?: string;
	readonly hostCredential: string;
	readonly named?: "another host";
	readonly url?: "this host";
}

const openBundled = Effect.fnUntraced(function* (app: NotesApp, { bearerToken, url }: Omit<BundledPage, "hostCredential"> = {}) {
	const runtime = yield* storyRuntime;
	runtime.addGlobalLayer(Layer.succeed(SocketClock, yield* Clock.Clock));
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const client = makeClient(
		{ journal: Journal },
		{
			runtime,
			webSocketConstructor: layerWebSocketConstructor,
			...(bearerToken === undefined ? {} : { bearerToken: Effect.succeed(bearerToken) }),
			...(url === undefined ? {} : { url: `${hostOf(app).baseUrl}/rpc` }),
		},
	);
	return { client, registry };
});

function told(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

type Opened = Effect.Success<ReturnType<typeof openBundled>>;

function read({ client, registry }: Opened) {
	const entries = client.api.journal.entries.query();
	const answer = until(AtomRegistry.toStream(registry, entries), (result) => !(AsyncResult.isInitial(result) || result.waiting), {
		name: "the journal",
	});
	return Effect.flatMap(answer, () => answered(AtomRegistry.getResult(registry, entries)));
}

// A page in an app bundle, such as a phone's, has no cookie: it reaches the host with what makeClient and nameHost give it.
export function bundleVerbs(app: NotesApp, tell: (line: string) => void) {
	function hostNamed({ hostCredential, named }: BundledPage) {
		const origin = named === undefined ? hostOf(app).baseUrl : "https://notes.example.com";
		return Effect.acquireRelease(
			Effect.sync(() => nameHost({ bearerToken: hostCredential === "no sessions" ? null : Effect.succeed(hostCredential), origin })),
			(release) => Effect.sync(release),
		);
	}
	function opens(page?: Omit<BundledPage, "hostCredential">) {
		return openBundled(app, page);
	}
	return {
		firstUseOutsidePage: (use: "query" | "Effect client") => {
			tell(`Node code makes a client that knows no host and uses its ${use}`);
			return Effect.flatMap(opens(), ({ client, registry }) =>
				use === "query"
					? answered(AtomRegistry.getResult(registry, client.api.journal.entries.query()), told)
					: answered(
							Effect.flatMap(client.client, (rpc) => rpc["journal.entries"]()),
							told,
						),
			);
		},
		journalBeside: (path: string) => {
			tell(`a page at ${path} that names no URL signs in as olivia and opens her journal`);
			return Effect.acquireRelease(
				Effect.sync(() => Reflect.set(globalThis, "location", { href: `${hostOf(app).baseUrl}${path}` })),
				() => Effect.sync(() => Reflect.deleteProperty(globalThis, "location")),
			).pipe(Effect.andThen(opens({ bearerToken: "olivia" })), Effect.flatMap(read), Effect.scoped);
		},
		journalIn: Effect.fnUntraced(function* (page: BundledPage) {
			tell("a page in an app bundle makes its client, then names its host, and opens the journal");
			const opened = yield* opens(page);
			yield* hostNamed(page);
			return yield* read(opened);
		}, Effect.scoped),
		journalOverEffectClient: Effect.fnUntraced(function* () {
			tell("a page in an app bundle names its host and reads the journal through its client's Effect client");
			const { client } = yield* opens();
			yield* hostNamed({ hostCredential: "olivia" });
			return yield* (yield* client.client)["journal.entries"]();
		}, Effect.scoped),
	};
}
