import { Effect, Tracer } from "effect";
import { answered, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";
import { authRequest, client } from "#test/app/clients.ts";
import { type State, started } from "#test/app/state.ts";

export type Forgery = "unsigned" | "tampered" | "cookie value";

export interface Caller {
	readonly bearer?: string;
	readonly cookie?: string;
	readonly forged?: readonly [Forgery, string];
	// The app's own page when "the app"; a caller without it sends no Origin.
	readonly from?: string;
	readonly message?: Readonly<Record<string, string>>;
	readonly requestId?: string;
}

export function traceOf(requestId: string) {
	return Buffer.from(requestId).toString("hex").padEnd(32, "0").slice(0, 32);
}

export function spanOf(requestId: string) {
	return Tracer.externalSpan({ sampled: true, spanId: "1234567890abcdef", traceId: traceOf(requestId) });
}

export function requestHeaders(requestId: string) {
	const { spanId, traceId } = spanOf(requestId);
	return { traceparent: `00-${traceId}-${spanId}-01`, "x-request-id": requestId };
}

type Client = Effect.Success<ReturnType<typeof client>>;
type Storage = Effect.Success<typeof authTestDatabase>;

export function stored<A, E, R>(read: (storage: Storage) => Effect.Effect<A, E, R>) {
	return Effect.flatMap(authTestDatabase, read);
}

export function callers(state: State) {
	const { accounts } = state;
	const host = started(state);
	function account(name: string) {
		const value = accounts.get(name);
		if (value === undefined) {
			throw new Error(`No account named ${name}.\nhelp: Start the story with signedIn("${name}").`);
		}
		return value;
	}
	function forged([kind, name]: readonly [Forgery, string]) {
		const { cookie, credential } = account(name);
		const [token = ""] = credential.split(".");
		return {
			"cookie value": cookie.split("=")[1],
			tampered: `${token}.tampered`,
			unsigned: token,
		}[kind];
	}
	function headersOf(caller: Caller): Record<string, string> {
		return {
			...(caller.from === undefined ? {} : { origin: caller.from === "the app" ? host.baseUrl : caller.from }),
			...(caller.bearer === undefined ? {} : { authorization: `Bearer ${account(caller.bearer).credential}` }),
			...(caller.forged === undefined ? {} : { authorization: `Bearer ${forged(caller.forged)}` }),
			...(caller.cookie === undefined ? {} : { cookie: account(caller.cookie).cookie }),
			...(caller.requestId === undefined ? {} : requestHeaders(caller.requestId)),
		};
	}
	function rpc<A, E, R>(caller: Caller, call: (operations: Client) => Effect.Effect<A, E, R>, transport?: "socket") {
		return Effect.flatMap(client(host, headersOf(caller), transport), call);
	}
	return {
		account,
		answerTo: <A, E, R>(
			caller: Caller,
			call: (operations: Client) => Effect.Effect<A, E, R>,
			{ transport, words = errorWords }: { readonly transport?: "socket"; readonly words?: (error: unknown) => string } = {},
		) => answered(rpc(caller, call, transport), words),
		auth: (path: string, caller: Caller, body?: unknown) => authRequest(host, path, headersOf(caller), body),
		headersOf,
		host,
		idOf: (name: string) => account(name).user.id,
		// Every readout names people, so a story never compares generated ids.
		named: (text: string) => [...accounts].reduce((named, [name, { user }]) => named.replaceAll(user.id, name), text),
		rpc,
		state,
	};
}

export type Callers = ReturnType<typeof callers>;
