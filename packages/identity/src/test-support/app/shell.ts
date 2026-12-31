import * as NodeWs from "@effect/platform-node/NodeWS";
import { createAuthClient } from "better-auth/client";
import { Deferred, Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Socket from "effect/socket/Socket";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { type ShellPreflight, webViewPreflight } from "@shivaedev/test-kits/native/adapters/webViewPreflight.ts";
import { sessionCredentialPlugin } from "#client/adapters/sessionCredentialPlugin.ts";
import { preferencesPlugin } from "#client/preferencesPlugin.ts";
import { SessionCredential, storedCredential } from "#client/SessionCredential.ts";
import type { PhoneSignIn } from "#signInOnPhone.ts";
import { Members } from "#test/app/api.ts";
import type { Host } from "#test/app/host.ts";
import { NATIVE_ORIGIN } from "#test/app/settings.ts";

export interface HeldAnswer {
	readonly arrived: Deferred.Deferred<void>;
	readonly release: Deferred.Deferred<void>;
}

// The shell keeps its credential in memory where an application's Layer would reach OS secure storage.
export function memoryCredential() {
	const stored: { locked: boolean; provider: PhoneSignIn | undefined; value: string | null } = { locked: false, provider: undefined, value: null };
	const login = SessionCredential.of({
		clear: Effect.sync(() => {
			stored.value = null;
		}),
		openProvider: (started) =>
			Effect.sync(() => {
				stored.provider = started;
			}),
		read: Effect.sync(() => (stored.locked ? null : stored.value)),
		write: (value) =>
			Effect.sync(() => {
				stored.value = value;
			}),
	});
	return { layer: Layer.succeed(SessionCredential, login), login, stored };
}

export function nativeShell(host: Host) {
	const credential = memoryCredential();
	const modes = new Set<string>();
	const network: { hold: HeldAnswer | undefined } = { hold: undefined };
	const preflights: ShellPreflight[] = [];
	async function shellFetch(input: string | URL | Request, init?: RequestInit) {
		modes.add(init?.credentials ?? "default");
		await webViewPreflight(fetch, preflights, NATIVE_ORIGIN, String(input), init);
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
		const webView = Layer.succeed(Socket.WebSocketConstructor, (url, protocols) => {
			if (protocols !== undefined && typeof protocols !== "string" && !Array.isArray(protocols)) {
				throw new Error("The WebView cannot set upgrade headers");
			}
			return new NodeWs.WebSocket(url, protocols, { origin: NATIVE_ORIGIN });
		});
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(current) => Effect.sync(() => current.dispose()),
		);
		const runtime = Atom.context();
		const made = makeClient(
			{ members: Members },
			{
				bearerToken: Effect.provide(storedCredential, credential.layer),
				runtime,
				url: `${host.baseUrl}/rpc`,
				webSocketConstructor: webView,
			},
		);
		return { made, registry };
	});
	const readOverSocket = Effect.fnUntraced(function* () {
		const { made, registry } = yield* connect();
		return yield* AtomRegistry.getResult(registry, made.runtime.atom(made.api.members.profile.run()).pipe(Atom.setIdleTTL(0)));
	});
	return { auth, credential, fetch: shellFetch, modes, network, preflights, readOverSocket };
}

export type NativeShell = ReturnType<typeof nativeShell>;
