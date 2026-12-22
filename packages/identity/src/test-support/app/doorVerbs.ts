import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { type Caller, type Callers, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { authRequest, client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";
import { emailOf } from "#test/app/people.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";
import { refusalWords } from "#test/refusalWords.ts";
import { socketUpgrade } from "#test/socketUpgrade.ts";

// What a signed-in client asks to send: its credential, its body and the two account preference headers.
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

export function doorVerbs(host: Host, { headersOf, named, remember, words }: Callers, tell: (line: string) => void) {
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
	const doors = {
		lastCors: () => Effect.sync(() => (last === undefined ? "no response yet" : corsOf(last.headers))),
		// Page script can read the body and this header but no HttpOnly cookie, so these are the places a session token could leak.
		lastTokens: () =>
			Effect.sync(() => ({
				body: /"token":"[^"]+"/u.test(last?.body ?? "") ? "returned" : "none",
				header: last?.headers.has("set-auth-token") === true ? "returned" : "none",
			})),
		preflight: (path: string, origin: string) =>
			Effect.gen(function* () {
				tell(`${origin} sends a CORS preflight for POST ${path}`);
				const { headers, status } = yield* Effect.promise(() =>
					fetch(`${host.baseUrl}${path}`, {
						headers: { "access-control-request-headers": REQUESTED_HEADERS, "access-control-request-method": "POST", origin },
						method: "OPTIONS",
					}),
				);
				return { allowHeaders: headers.get("access-control-allow-headers") ?? "none", ...corsOf(headers), status };
			}),
		profile: (caller: Caller, transport: "HTTP" | "socket" = "HTTP") =>
			Effect.gen(function* () {
				tell(`${words(caller)} reads the profile over ${transport}`);
				if (transport === "socket") {
					const rpc = yield* client(host, headersOf(caller), "socket");
					const answer = yield* answered(rpc("members.profile", undefined, { headers: caller.message ?? {} }));
					return typeof answer === "string" ? answer : `${named(String(answer.identity.id))}'s profile`;
				}
				// The host answers a refused origin before RPC, so the story reads the raw response.
				const answer = yield* kept(
					Effect.promise(async () => {
						const response = await fetch(`${host.baseUrl}/rpc`, {
							body: `${JSON.stringify({ _tag: "Request", headers: Object.entries(caller.message ?? {}), id: "0", payload: null, tag: "members.profile" })}\n`,
							headers: { "content-type": "application/ndjson", ...headersOf(caller) },
							method: "POST",
						});
						return { body: await response.text(), headers: response.headers, status: response.status };
					}),
				);
				return profileWords(answer);
			}),
		providerPostsBack: (provider: string, origin: string) =>
			Effect.gen(function* () {
				tell(`the browser posts ${provider}'s answer to its callback from ${origin}`);
				const response = yield* Effect.promise(() =>
					fetch(`${host.baseUrl}/api/auth/callback/${provider}`, {
						body: new URLSearchParams({ code: "answer", state: "started" }),
						headers: { origin },
						method: "POST",
						redirect: "manual",
					}),
				);
				const target = response.headers.get("location");
				return target === null ? `refused with HTTP ${response.status}` : `sent on to ${new URL(target).pathname}`;
			}),
		session: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} reads the session through the auth route`);
				const answer = yield* kept(authRequest(host, "get-session", headersOf(caller)));
				if (answer.body === "null") {
					return "no session";
				}
				return /"user":\{.*?"id":"(?<name>[^"]+)"/u.exec(named(answer.body))?.groups?.name ?? refused(answer);
			}),
		sessionLookups: () => Effect.sync(() => host.lookups.sessions),
		signIn: (name: string, from = host.baseUrl) =>
			Effect.gen(function* () {
				tell(`${name} signs in with a password from ${from}`);
				const answer = yield* kept(authRequest(host, "sign-in/email", { origin: from }, { email: emailOf(name), password: CURRENT_PASSWORD }));
				return {
					answer: answer.status === HttpStatus.fromLiteral("OK") ? "signed in" : refused(answer),
					cookie: /session_token=[^;]+;.*HttpOnly/iu.test(answer.headers.get("set-cookie") ?? "") ? "HttpOnly" : "none",
					credential: answer.headers.get("set-auth-token") === null ? "none" : "issued",
				};
			}),
		signsInAgain: (name: string) =>
			Effect.gen(function* () {
				tell(`${name} signs in again from the phone, which still sends the old bearer`);
				const headers = headersOf({ bearer: name, from: NATIVE_ORIGIN });
				const answer = yield* authRequest(host, "sign-in/email", headers, { email: emailOf(name), password: CURRENT_PASSWORD });
				remember(`${name}'s new session`, name, answer.headers.get("set-auth-token") ?? "none");
			}),
		signsOut: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} signs out through the auth route`);
				const answer = yield* authRequest(host, "sign-out", headersOf(caller), {});
				return answer.status === HttpStatus.fromLiteral("OK") ? "signed out" : refused(answer);
			}),
		socketUpgrade: (origin: string) => {
			tell(`a WebView at ${origin} opens the RPC socket for first-frame authentication`);
			return socketUpgrade(`${host.baseUrl.replace(/^http/u, "ws")}/rpc?auth=frame`, origin);
		},
	};
	return {
		...doors,
		// One page tries each door with the credentials of one member, so a story compares every answer at once.
		everyDoor: (origin: string, name: string) =>
			Effect.gen(function* () {
				const bearer = { bearer: name, from: origin };
				const cookie = { cookie: name, from: origin };
				return {
					authPreflight: yield* doors.preflight("/api/auth/sign-in/email", origin),
					profileByBearer: yield* doors.profile(bearer),
					profileByCookie: yield* doors.profile(cookie),
					profileByForgedMessage: yield* doors.profile({ ...cookie, message: { origin: host.baseUrl } }),
					profileCors: yield* doors.lastCors(),
					rpcPreflight: yield* doors.preflight("/rpc", origin),
					sessionByBearer: yield* doors.session(bearer),
					sessionByCookie: yield* doors.session(cookie),
					sessionCors: yield* doors.lastCors(),
					signIn: yield* doors.signIn(name, origin),
					socket: yield* doors.socketUpgrade(origin),
				};
			}),
	};
}
