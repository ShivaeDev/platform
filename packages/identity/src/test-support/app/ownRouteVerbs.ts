import { Cause, Effect, Exit } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { Caller, Callers } from "#test/app/callers.ts";

const QUESTION = JSON.stringify({
	context: [],
	forwardedProps: { userId: "bob" },
	messages: [{ content: "Who am I?", id: "1", role: "user" }],
	runId: "1",
	state: {},
	threadId: "bob",
	tools: [],
});

export function ownRouteVerbs({ headersOf, host, named, state }: Callers) {
	function ask(caller: Caller, method: "GET" | "POST", path: string, body?: string) {
		return Effect.promise(async () => {
			const answer = await fetch(`${host.baseUrl}${path}`, {
				headers: { ...headersOf(caller), ...(body === undefined ? {} : { "content-type": "application/json" }) },
				method,
				...(body === undefined ? {} : { body }),
			});
			return { body: await answer.text(), headers: answer.headers, status: answer.status };
		});
	}
	return {
		downloads: (caller: Caller, path: string) =>
			Effect.map(Effect.exit(ask(caller, "GET", path)), (exit) => (Exit.isSuccess(exit) ? "arrived whole" : "broke off")),
		gets: (caller: Caller, path: string) => Effect.map(ask(caller, "GET", path), ({ body, status }) => ({ body, status })),
		// What each of the named people hears from a route, or the status that refused them.
		hears: (method: "GET" | "POST", path: string, body?: string) =>
			Effect.map(
				Effect.forEach(["a stranger", ...state.accounts.keys()], (name) =>
					Effect.map(
						ask(name === "a stranger" ? {} : { cookie: name }, method, path, body),
						(answer) => [name, answer.status === HttpStatus.fromLiteral("OK") ? answer.body : answer.status] as const,
					),
				),
				Object.fromEntries,
			),
		helperKnows: (caller: Caller) =>
			Effect.map(ask(caller, "POST", "/helper", QUESTION), ({ body, status }) =>
				status === HttpStatus.fromLiteral("OK") ? /"TOOL_CALL_RESULT".*"content":"(?<name>[^"]+)"/u.exec(named(body))?.groups?.name : status,
			),
		linesOf: (line: string) =>
			host.logs
				.filter(({ message }) => [message].flat()[0] === line)
				.map(({ annotations }) => `${annotations["http.route"]} for ${named(String(annotations.userId))}`),
		routeFailures: () =>
			host.logs
				.filter(({ message }) => String([message].flat()[0]).startsWith("Route "))
				.map(({ annotations, cause, level, message }) => ({
					level,
					line: [message].flat()[0],
					reason: Cause.pretty(cause).split("\n")[0],
					route: annotations["http.route"],
					...(annotations.userId === undefined ? {} : { user: named(String(annotations.userId)) }),
				})),
		// What a browser and the caches on the way are told about an answer.
		rulesOf: (caller: Caller, path: string) =>
			Effect.map(ask(caller, "GET", path), ({ headers }) => ({
				cache: headers.get("cache-control"),
				content: headers.get("content-security-policy"),
			})),
		shredded: () => host.shredded,
	};
}
