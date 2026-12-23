import { Cause, Effect, Exit, Layer, References } from "effect";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { credentials, type FakeGitHub, PERSONAL_TOKENS } from "#test/fakeGitHub.ts";

export const PRIVATE_QUERY = "private-query-secret";
export const UNUSABLE_KEY = "unusable-private-key-secret";

export const recorded = Effect.gen(function* () {
	const spans = yield* spanRecorder;
	const logs = yield* logRecorder;
	const failures: unknown[] = [];
	return {
		failures,
		layer: Layer.mergeAll(logs.layer, spans.layer, Layer.succeed(References.MinimumLogLevel, "All")),
		logs: logs.logs,
		spans: spans.spans,
	};
});

type Recorded = Effect.Success<typeof recorded>;

function places({ failures, logs, spans }: Recorded) {
	return {
		failures: failures.map((failure) => ({ failure, rendered: Cause.pretty(Cause.fail(failure)) })),
		logs: logs.map(({ annotations, cause, message }) => ({ annotations, cause: Cause.pretty(cause), message })),
		"span events": spans.map(({ events }) => events.map(([event, , fields]) => ({ event, fields }))),
		spans: spans.map(({ attributes, name, status }) => ({
			attributes: [...attributes],
			exit: status._tag === "Ended" ? status.exit : undefined,
			failure: status._tag === "Ended" && Exit.isFailure(status.exit) ? Cause.pretty(status.exit.cause) : undefined,
			name,
		})),
	};
}

function secretsSent({ server }: FakeGitHub): Readonly<Record<string, readonly string[]>> {
	return {
		"a token": [...Object.values(PERSONAL_TOKENS), credentials.tokenPrefix],
		"an App JWT": server.requests.flatMap(({ headers }) => (headers.authorization?.startsWith("Bearer ey") ? [headers.authorization.slice(7)] : [])),
		"the private key": [credentials.privateKey.split("\n")[1] ?? credentials.privateKey, UNUSABLE_KEY],
		"the webhook secret": [credentials.webhookSecret],
	};
}

export function secretsSeen(github: FakeGitHub, recording: Recorded) {
	return Object.entries(places(recording)).flatMap(([place, content]) => {
		const text = JSON.stringify(content);
		// Effect's HTTP client puts the whole address on its own span, so a private query is looked for everywhere else.
		const secrets = { ...secretsSent(github), ...(place === "spans" ? {} : { "the private query": [PRIVATE_QUERY] }) };
		return Object.entries(secrets).flatMap(([name, values]) => (values.some((value) => text.includes(value)) ? [`${name} in ${place}`] : []));
	});
}

export function warnings({ logs }: Recorded) {
	return logs.map(({ message }) => (Array.isArray(message) ? message[0] : message));
}
