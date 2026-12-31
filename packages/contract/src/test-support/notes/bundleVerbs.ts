import { layerWebSocketConstructor } from "@effect/platform-node/NodeSocket";
import { WebSocket } from "@effect/platform-node/NodeWS";
import { Clock, Effect, Layer, type Scope } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { makeClient } from "#makeClient.ts";
import { nameHost } from "#namedHost.ts";
import { SocketClock } from "#SocketClock.ts";
import { Journal } from "#test/journal/Journal.ts";
import { openRegistry, screenOf } from "#test/notes/screen.ts";

export interface BundledPage {
	readonly bearerToken?: string;
	readonly hostCredential: string;
	readonly named?: "another host";
	readonly url?: "this host";
}

type OwnClient = Omit<BundledPage, "hostCredential"> & { readonly connects?: "as a browser does" };

function told(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

// A page in an app bundle, such as a phone's, has no cookie: it reaches the host with what makeClient and nameHost give it.
export function bundleVerbs(baseUrl: string) {
	const opens = Effect.fnUntraced(function* ({ bearerToken, connects, url }: OwnClient = {}) {
		const runtime = yield* storyRuntime;
		runtime.addGlobalLayer(Layer.succeed(SocketClock, yield* Clock.Clock));
		const registry = yield* openRegistry;
		const { api, client } = makeClient(
			{ journal: Journal },
			{
				runtime,
				...(connects === undefined ? { webSocketConstructor: layerWebSocketConstructor } : {}),
				...(bearerToken === undefined ? {} : { bearerToken: Effect.succeed(bearerToken) }),
				...(url === undefined ? {} : { url: `${baseUrl}/rpc` }),
			},
		);
		const entries = api.journal.entries.query();
		return {
			firstUse: {
				"Effect client": Effect.flatMap(client, (rpc) => rpc["journal.entries"]()),
				query: Effect.suspend(() => AtomRegistry.getResult(registry, entries)),
			},
			journal: screenOf(registry, { "the journal": entries }).opens("the journal"),
		};
	});
	function hostNamed({ hostCredential, named }: BundledPage) {
		const origin = named === undefined ? baseUrl : "https://notes.example.com";
		return Effect.acquireRelease(
			Effect.sync(() => nameHost({ bearerToken: hostCredential === "no sessions" ? null : Effect.succeed(hostCredential), origin })),
			(release) => Effect.sync(release),
		);
	}
	function withGlobal(key: string | symbol, value: unknown) {
		return Effect.acquireRelease(
			Effect.sync(() => Reflect.set(globalThis, key, value)),
			() => Effect.sync(() => Reflect.deleteProperty(globalThis, key)),
		);
	}
	return {
		firstUseOutsidePage: (use: "Effect client" | "query") =>
			Effect.flatMap(opens(), ({ firstUse }) => answered<string, unknown, Scope.Scope>(firstUse[use], told)),
		journalAfterEarlyConnection: Effect.fnUntraced(function* (early: "lost" | "still open") {
			const connection = yield* Effect.acquireRelease(
				Effect.sync(() => new WebSocket(`${baseUrl.replace("http", "ws")}/rpc`, { headers: { cookie: "person=olivia", origin: baseUrl } })),
				(socket) => Effect.sync(() => socket.terminate()),
			);
			yield* withGlobal(Symbol.for("@shivaedev/contract/EarlySocket"), connection);
			yield* Effect.callback((resume) => {
				connection.once("open", () => resume(Effect.void));
			});
			if (early === "lost") {
				yield* Effect.callback((resume) => {
					connection.once("close", () => resume(Effect.void)).close();
				});
			}
			return yield* (yield* opens({ connects: "as a browser does", url: "this host" })).journal;
		}, Effect.scoped),
		journalBeside: Effect.fnUntraced(function* (path: string) {
			yield* withGlobal("location", { href: `${baseUrl}${path}` });
			return yield* (yield* opens({ bearerToken: "olivia" })).journal;
		}, Effect.scoped),
		journalIn: Effect.fnUntraced(function* (page: BundledPage) {
			const { journal } = yield* opens(page);
			yield* hostNamed(page);
			return yield* journal;
		}, Effect.scoped),
		journalOverEffectClient: Effect.fnUntraced(function* () {
			const { firstUse } = yield* opens();
			yield* hostNamed({ hostCredential: "olivia" });
			return yield* firstUse["Effect client"];
		}, Effect.scoped),
	};
}
