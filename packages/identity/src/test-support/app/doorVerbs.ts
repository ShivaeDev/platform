import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Caller, Callers } from "#test/app/callers.ts";
import { emailOf } from "#test/app/people.ts";
import { NATIVE_ORIGIN } from "#test/app/settings.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";
import { refusalWords } from "#test/refusalWords.ts";
import { socketUpgrade } from "#test/socketUpgrade.ts";

export const REQUESTED_HEADERS = "authorization, content-type, x-platform-account-locale, x-platform-account-timezone";

interface Answered {
	readonly body: string;
	readonly headers: Headers;
	readonly status: number;
}

function corsOf(headers: Headers) {
	return {
		allowOrigin: headers.get("access-control-allow-origin") ?? "none",
		credentials: headers.get("access-control-allow-credentials") === "true" ? "allowed" : "not allowed",
		exposed: headers.get("access-control-expose-headers") ?? "none",
		vary: (headers.get("vary") ?? "").includes("Origin") ? "Origin" : "none",
	};
}

function refused({ body, status }: Answered) {
	return status === HttpStatus.fromLiteral("Forbidden") ? `forbidden: ${refusalWords(body)}` : `unexpected answer ${status} ${body}`;
}

export function doorVerbs({ account, answerTo, auth, headersOf, host, named, state }: Callers) {
	let last: Answered | undefined;
	function kept(answer: Effect.Effect<Answered>) {
		return Effect.tap(answer, (value) =>
			Effect.sync(() => {
				last = value;
			}),
		);
	}
	function profileWords(answer: Answered) {
		const failure = /"_tag":"(?<tag>Forbidden|Unauthorized|AuthUnavailable)"/u.exec(answer.body)?.groups?.tag;
		if (failure !== undefined) {
			return `failed with ${failure === "AuthUnavailable" ? "auth unavailable" : failure.toLowerCase()}`;
		}
		const owner = /"identity":\{"id":"(?<name>[^"]+)"\}/u.exec(named(answer.body))?.groups?.name;
		return owner === undefined ? refused(answer) : `${owner}'s profile`;
	}
	function preflight(path: string, origin: string) {
		return Effect.promise(async () => {
			const { headers, status } = await fetch(`${host.baseUrl}${path}`, {
				headers: { "access-control-request-headers": REQUESTED_HEADERS, "access-control-request-method": "POST", origin },
				method: "OPTIONS",
			});
			return { allowHeaders: headers.get("access-control-allow-headers") ?? "none", ...corsOf(headers), status };
		});
	}
	function profile(caller: Caller, transport: "HTTP" | "socket" = "HTTP") {
		if (transport === "socket") {
			return Effect.map(
				answerTo(
					caller,
					(ask) =>
						Effect.map(ask("members.profile", undefined, { headers: caller.message ?? {} }), ({ identity }) => `${String(identity.id)}'s profile`),
					{ transport },
				),
				named,
			);
		}
		// The host answers a refused origin before RPC, so the story reads the raw response.
		const request = Effect.promise(async () => {
			const response = await fetch(`${host.baseUrl}/rpc`, {
				body: `${JSON.stringify({ _tag: "Request", headers: Object.entries(caller.message ?? {}), id: "0", payload: null, tag: "members.profile" })}\n`,
				headers: { "content-type": "application/ndjson", ...headersOf(caller) },
				method: "POST",
			});
			return { body: await response.text(), headers: response.headers, status: response.status };
		});
		return Effect.map(kept(request), profileWords);
	}
	function session(caller: Caller) {
		return Effect.map(kept(auth("get-session", caller)), (answer) =>
			answer.body === "null" ? "no session" : (/"user":\{.*?"id":"(?<name>[^"]+)"/u.exec(named(answer.body))?.groups?.name ?? refused(answer)),
		);
	}
	function signIn(name: string, from: string = host.baseUrl) {
		const answers = kept(auth("sign-in/email", { from }, { email: emailOf(name), password: CURRENT_PASSWORD }));
		return Effect.map(answers, (answer) => ({
			answer: answer.status === HttpStatus.fromLiteral("OK") ? "signed in" : refused(answer),
			cookie: /session_token=[^;]+;.*(?<kind>HttpOnly(?:; Secure)?)/iu.exec(answer.headers.get("set-cookie") ?? "")?.groups?.kind ?? "none",
			credential: answer.headers.get("set-auth-token") === null ? "none" : "issued",
		}));
	}
	function lastCors() {
		return last === undefined ? "no response yet" : corsOf(last.headers);
	}
	function opensSocket(origin: string) {
		return socketUpgrade(`${host.baseUrl.replace(/^http/u, "ws")}/rpc?auth=frame`, origin);
	}
	return {
		everyDoor: (origin: string, name: string) => {
			const bearer = { bearer: name, from: origin };
			const cookie = { cookie: name, from: origin };
			return Effect.all({
				authPreflight: preflight("/api/auth/sign-in/email", origin),
				profileByBearer: profile(bearer),
				profileByCookie: profile(cookie),
				profileByForgedMessage: profile({ ...cookie, message: { origin: host.baseUrl } }),
				profileCors: Effect.sync(lastCors),
				rpcPreflight: preflight("/rpc", origin),
				sessionByBearer: session(bearer),
				sessionByCookie: session(cookie),
				sessionCors: Effect.sync(lastCors),
				signIn: signIn(name, origin),
				socket: opensSocket(origin),
			});
		},
		lastCors,
		// Page script can read the body and this header but no HttpOnly cookie, so these are the places a session token could leak.
		lastTokens: () => ({
			body: /"token":"[^"]+"/u.test(last?.body ?? "") ? "returned" : "none",
			header: last?.headers.has("set-auth-token") === true ? "returned" : "none",
		}),
		opensSocket,
		preflight,
		profile,
		providerPostsBack: (provider: string, origin: string) =>
			Effect.promise(async () => {
				const response = await fetch(`${host.baseUrl}/api/auth/callback/${provider}`, {
					body: new URLSearchParams({ code: "answer", state: "started" }),
					headers: { origin },
					method: "POST",
					redirect: "manual",
				});
				const target = response.headers.get("location");
				return target === null ? `refused with HTTP ${response.status}` : `sent on to ${new URL(target).pathname}`;
			}),
		session,
		signIn,
		signsInAgain: Effect.fnUntraced(function* (name: string) {
			const answer = yield* auth("sign-in/email", { bearer: name, from: NATIVE_ORIGIN }, { email: emailOf(name), password: CURRENT_PASSWORD });
			state.accounts.set(`${name}'s new session`, { ...account(name), credential: answer.headers.get("set-auth-token") ?? "none" });
		}),
		signsOut: (caller: Caller) =>
			Effect.map(auth("sign-out", caller, {}), (answer) => (answer.status === HttpStatus.fromLiteral("OK") ? "signed out" : refused(answer))),
	};
}
