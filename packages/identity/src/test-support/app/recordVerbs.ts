import { Cause, Effect } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { type Caller, type Callers, spanOf } from "#test/app/callers.ts";
import { client } from "#test/app/clients.ts";
import type { Host } from "#test/app/host.ts";

function reasonOf(error: unknown) {
	if (error instanceof Error) {
		return error.message;
	}
	return typeof error === "string" ? error : JSON.stringify(error);
}

export function recordVerbs(host: Host, { account, headersOf, named, words }: Callers, tell: (line: string) => void) {
	function outputs() {
		return {
			logs: JSON.stringify(host.logs.map(({ annotations, message }) => ({ annotations, message }))),
			spans: JSON.stringify(host.receiver.spans),
		};
	}
	function spanValue(span: Host["receiver"]["spans"][number], key: string) {
		return span.attributes.find((attribute) => attribute.key === key)?.value.stringValue;
	}
	return {
		accountLookups: () => Effect.sync(() => host.lookups.accounts),
		accountReads: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} calls a handler that reads the linked accounts three times`);
				return yield* answered((yield* client(host, headersOf(caller)))("linked.accounts", undefined));
			}),
		callsAtOnce: (names: readonly string[]) =>
			Effect.gen(function* () {
				tell(`${names.join(", ")} call at the same time`);
				return yield* Effect.forEach(
					names,
					(name, index) =>
						Effect.gen(function* () {
							const requestId = `request-${index + 1}`;
							const answer = yield* answered((yield* client(host, headersOf({ cookie: name, requestId })))("members.profile", undefined));
							return `${requestId}: ${typeof answer === "string" ? answer : named(String(answer.identity.id))}`;
						}),
					{ concurrency: "unbounded" },
				);
			}),
		credentialLeaks: (name: string) =>
			Effect.sync(() => {
				const { credential } = account(name);
				const secrets = { credential, "encoded credential": encodeURIComponent(credential), token: credential.split(".")[0] ?? "" };
				return Object.entries(outputs()).flatMap(([output, text]) =>
					Object.entries(secrets)
						.filter(([, secret]) => text.includes(secret))
						.map(([secret]) => `${secret} in ${output}`),
				);
			}),
		diagnosticMentions: (text: string) =>
			Effect.sync(() =>
				Object.entries(outputs())
					.filter(([, output]) => output.includes(text))
					.map(([output]) => output),
			),
		errors: () => Effect.sync(() => host.logs.filter(({ level }) => level === "Error").map(({ message }) => message)),
		greeting: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} asks for the public greeting`);
				return named(yield* answered((yield* client(host, headersOf(caller)))("public.greeting", undefined)));
			}),
		handled: () =>
			Effect.sync(() =>
				host.logs
					.filter(({ message }) => message === "handled")
					.map(({ annotations }) => `${annotations.requestId}: ${named(String(annotations.userId))}`)
					.toSorted(),
			),
		hostStops: () => {
			tell("the host stops and exports its spans");
			return host.stop;
		},
		identity: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} calls a handler that reads only the identity`);
				return yield* answered((yield* client(host, headersOf(caller)))("ids.whoami", undefined));
			}),
		// Why something failed, each reason once, as the operator reads it from the causes in the log.
		loggedReasons: () =>
			Effect.sync(() => [...new Set(host.logs.filter(({ cause }) => cause.reasons.length > 0).map(({ cause }) => reasonOf(Cause.squash(cause))))]),
		messageShown: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} reads what the app says when the call fails`);
				return yield* Effect.flip((yield* client(host, headersOf(caller)))("ids.whoami", undefined)).pipe(Effect.map(({ message }) => message));
			}),
		providerFailures: () =>
			Effect.sync(() =>
				host.logs
					.filter(({ level }) => level === "Error")
					.map(({ annotations, message }) => {
						const [logged, cause] = Array.isArray(message) ? message : [message];
						return { cookie: cause?.cookie, logged, message: cause?.message, method: annotations["rpc.method"] };
					}),
			),
		recordsDiagnostics: (caller: Caller) =>
			Effect.promise(async () => {
				tell(`an HTTP route records the headers of ${words(caller)} in its diagnostics`);
				await (await fetch(`${host.baseUrl}/diagnostic`, { headers: headersOf(caller) })).text();
			}),
		sees: (caller: Caller) =>
			Effect.gen(function* () {
				tell(`${words(caller)} calls a handler that returns all it sees of the caller`);
				const answer = answered((yield* client(host, headersOf(caller)))("members.profile", undefined));
				return yield* caller.requestId === undefined ? answer : Effect.withParentSpan(answer, spanOf(caller.requestId));
			}),
		// What a caller could put inside a message when its request carries no credential.
		smuggled: (name: string) =>
			Effect.sync(() => ({ authorization: `Bearer ${account(name).credential}`, cookie: account(name).cookie, origin: host.baseUrl })),
		tracedCallers: () =>
			Effect.sync(() =>
				host.receiver.spans
					.filter((span) => ["desk.read", "members.profile"].includes(span.name) && spanValue(span, "user.id") !== undefined)
					.map((span) => `${spanValue(span, "request.id")}: ${named(spanValue(span, "user.id") ?? "")}`)
					.toSorted(),
			),
		userId: (name: string) => Effect.sync(() => account(name).user.id),
		warnings: () => Effect.sync(() => host.logs.filter(({ level }) => level === "Warn").map(({ message }) => String(message))),
	};
}
