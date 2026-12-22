import { Tracer } from "effect";
import type { Account } from "#test/app/people.ts";

export const NATIVE_ORIGIN = "capacitor://localhost";
export const ANDROID_ORIGIN = "https://localhost";

export type Forgery = "unsigned" | "prefixed" | "tampered" | "malformed" | "invented" | "cookie value";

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

export function callers(baseUrl: () => string, accounts: Map<string, Account>) {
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
			invented: "invalid.signature",
			malformed: "%broken",
			prefixed: `x${credential}`,
			tampered: `${token}.tampered`,
			unsigned: token,
		}[kind];
	}
	return {
		account,
		headersOf: (caller: Caller): Record<string, string> => ({
			...(caller.from === undefined ? {} : { origin: caller.from === "the app" ? baseUrl() : caller.from }),
			...(caller.bearer === undefined ? {} : { authorization: `Bearer ${account(caller.bearer).credential}` }),
			...(caller.forged === undefined ? {} : { authorization: `Bearer ${forged(caller.forged)}` }),
			...(caller.cookie === undefined ? {} : { cookie: account(caller.cookie).cookie }),
			...(caller.requestId === undefined ? {} : requestHeaders(caller.requestId)),
		}),
		// Every readout names people, so a story never compares generated ids.
		named: (text: string) => [...accounts].reduce((named, [name, { user }]) => named.replaceAll(user.id, name), text),
		remember: (label: string, name: string, credential: string) => {
			accounts.set(label, { ...account(name), credential });
		},
		words: (caller: Caller) => {
			const parts = Object.entries(caller).map(([key, value]) => `${key} ${typeof value === "string" ? value : JSON.stringify(value)}`);
			return parts.length === 0 ? "a caller without a credential" : `a caller with ${parts.join(", ")}`;
		},
	};
}

export type Callers = ReturnType<typeof callers>;
