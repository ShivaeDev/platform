import * as NodeWs from "@effect/platform-node/NodeWS";
import { createAuthClient } from "better-auth/client";
import { Deferred, Effect, Layer, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Socket from "effect/socket/Socket";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { ResumeSource } from "@shivaedev/contract/resume.ts";
import { type ShellPreflight, webViewPreflight } from "@shivaedev/test-kits/native/adapters/webViewPreflight.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { sessionCredentialPlugin } from "#client/adapters/sessionCredentialPlugin.ts";
import { preferencesPlugin } from "#client/preferencesPlugin.ts";
import { SessionCredential, storedCredential } from "#client/SessionCredential.ts";
import { Members } from "#test/app/api.ts";
import { NATIVE_ORIGIN } from "#test/app/callers.ts";
import type { Host } from "#test/app/host.ts";

export interface HeldAnswer {
	readonly arrived: Deferred.Deferred<void>;
	readonly release: Deferred.Deferred<void>;
}

// The shell keeps its credential in memory where an application's Layer would reach OS secure storage.
export function memoryCredential() {
	const stored: { locked: boolean; value: string | null } = { locked: false, value: null };
	const layer = Layer.succeed(SessionCredential, {
		clear: Effect.sync(() => {
			stored.value = null;
		}),
		read: Effect.sync(() => (stored.locked ? null : stored.value)),
		write: (value) =>
			Effect.sync(() => {
				stored.value = value;
			}),
	});
	return { layer, stored };
}

export function nativeShell(host: Host) {
	const credential = memoryCredential();
	const modes = new Set<string>();
	const network: { hold: HeldAnswer | undefined } = { hold: undefined };
	const preflights: ShellPreflight[] = [];
	async function shellFetch(input: string | URL | Request, init?: RequestInit) {
		modes.add(init?.credentials ?? "default");
		await webViewPreflight(preflights, NATIVE_ORIGIN, String(input), init);
		const response = await fetch(input, init);
		const hold = network.hold;
		if (hold !== undefined && new URL(String(input)).pathname.endsWith("/get-session")) {
			network.hold = undefined;
			await Effect.runPromise(Deferred.succeed(hold.arrived, undefined).pipe(Effect.andThen(Deferred.await(hold.release))));
		}
		return response;
	}
	const auth = createAuthClient({
		"baseURL": host.baseUrl,
		fetchOptions: { customFetchImpl: shellFetch, headers: { origin: NATIVE_ORIGIN } },
		plugins: [sessionCredentialPlugin(credential.layer), preferencesPlugin()],
	});
	// Each connection is a new client, as a new session generation makes one, so its socket reads the stored credential.
	const connect = Effect.fnUntraced(function* () {
		const closed = yield* Deferred.make<{ code: number; reason: string }>();
		const urls: string[] = [];
		const webView = Layer.succeed(Socket.WebSocketConstructor, (url, protocols) => {
			if (protocols !== undefined && typeof protocols !== "string" && !Array.isArray(protocols)) {
				throw new Error("The WebView cannot set upgrade headers");
			}
			urls.push(url);
			const socket = new NodeWs.WebSocket(url, protocols, { origin: NATIVE_ORIGIN });
			socket.addEventListener("close", ({ code, reason }) => Effect.runSync(Deferred.succeed(closed, { code, reason })));
			return socket;
		});
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(current) => Effect.sync(() => current.dispose()),
		);
		const resumed = new Set<() => void>();
		const runtime = Atom.context();
		runtime.addGlobalLayer(
			Layer.succeed(ResumeSource, (notify) => {
				resumed.add(notify);
				return () => resumed.delete(notify);
			}),
		);
		const made = makeClient(
			{ members: Members },
			{
				bearerToken: Effect.provide(storedCredential, credential.layer),
				registry,
				runtime,
				url: `${host.baseUrl}/rpc`,
				webSocketConstructor: webView,
			},
		);
		return { closed: Deferred.await(closed), made, registry, resumed, urls };
	});
	const readOverSocket = Effect.fnUntraced(function* () {
		const { made, registry } = yield* connect();
		return yield* AtomRegistry.getResult(registry, made.runtime.atom(made.api.members.profile.run()).pipe(Atom.setIdleTTL(0)));
	});
	const follow = Effect.fnUntraced(function* (userId: string) {
		const { made, registry, ...connection } = yield* connect();
		const identity = made.api.members[LiveConnection].identity;
		if (identity !== undefined) {
			registry.set(identity, userId);
		}
		function answers<A, E>(query: Atom.Atom<AsyncResult.AsyncResult<A, E>>) {
			return AtomRegistry.toStream(registry, query).pipe(
				Stream.filter((result) => !(AsyncResult.isInitial(result) || result.waiting)),
				Stream.mapEffect((result) => answered(Effect.suspend(() => AsyncResult.toExit(result)))),
				Stream.map((answer) => (typeof answer === "string" ? answer : JSON.stringify(answer))),
			);
		}
		return {
			...connection,
			note: answers(made.api.members.note.query()),
			profile: answers(made.api.members.profile.query()),
		};
	});
	return { auth, credential, follow, modes, network, preflights, readOverSocket };
}

export type NativeShell = ReturnType<typeof nativeShell>;
