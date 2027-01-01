import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { createAuthClient } from "better-auth/client";
import { Effect, Option, Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { authAction } from "@shivaedev/client/authAction.ts";
import { hostOrigin } from "@shivaedev/client/hostOrigin.ts";
import type { AuthFailure } from "@shivaedev/identity/client/AuthFailure.ts";
import { accountRefusal } from "@shivaedev/identity/client/accountRefusal.ts";
import { authCall } from "@shivaedev/identity/client/adapters/authCall.ts";

export interface ConsentRequest {
	readonly answersTo: string;
	readonly name: string | undefined;
	readonly staysConnected: boolean;
}

const REFUSED = new Set<unknown>([400, 401, 404]);

function refusesRequest({ cause }: AuthFailure) {
	return Predicate.hasProperty(cause, "status") && REFUSED.has(cause.status);
}

function refusesGuest({ code }: AuthFailure) {
	return code === "GUEST_NEEDS_ACCOUNT";
}

function client() {
	return createAuthClient({ "baseURL": hostOrigin(), plugins: [oauthProviderClient()] });
}

export function consentCalls() {
	const program = authCall((query: string, signal) =>
		client().oauth2.publicClientPrelogin({ "client_id": new URLSearchParams(query).get("client_id") ?? "", "oauth_query": query }, { signal }),
	);
	const consent = authCall((answer: { readonly accept: boolean; readonly "oauth_query": string }, signal) =>
		client().oauth2.consent(answer, { signal }),
	);
	function answers(answer: Parameters<typeof consent>[0]) {
		return Effect.mapError(consent(answer), accountRefusal({}));
	}
	return {
		answer: authAction(answers),
		answers,
		// The server checks the signature over the whole query first, so what the page shows is what the program asked for.
		request: Atom.family((query: string) =>
			Atom.make(
				program(query).pipe(
					Effect.map((found) => readRequest(query, found?.client_name)),
					Effect.catchIf(refusesGuest, () => Effect.succeed("guest" as const)),
					Effect.catchIf(refusesRequest, () => Effect.succeedNone),
					Effect.mapError(accountRefusal({})),
				),
			),
		),
	};
}

const OWN_COMPUTER = new Set(["127.0.0.1", "[::1]", "localhost"]);

// Behind a scheme of its own a program can write any host, such as evil://claude.ai, so only the scheme says where the answer goes.
function placeOf({ host, hostname, protocol }: URL) {
	if (protocol !== "https:" && protocol !== "http:") {
		return `An app on this device (${protocol})`;
	}
	return OWN_COMPUTER.has(hostname) ? `This computer (${host})` : host;
}

function readRequest(query: string, name: string | undefined): Option.Option<ConsentRequest> {
	const request = new URLSearchParams(query);
	const address = Option.fromNullishOr(URL.parse(request.get("redirect_uri") ?? ""));
	return Option.map(address, (found) => ({
		answersTo: placeOf(found),
		name,
		staysConnected: (request.get("scope") ?? "").split(" ").includes("offline_access"),
	}));
}

export type ConsentCalls = ReturnType<typeof consentCalls>;
