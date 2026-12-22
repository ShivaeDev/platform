import { Effect } from "effect";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { PRIVATE_FIELD, WEBHOOK_SECRET } from "#test/fixture.ts";
import { type InboxState, loggedLines } from "#test/host.ts";
import { TIMESTAMPED_SECRET } from "#test/timestampedSource.ts";

const REQUEST_SPAN = "POST /hooks/:source";
const ERROR_STATUS = 2;

export function secretsSeenIn(state: InboxState) {
	const places = {
		"exported telemetry": state.receiver?.requests.map(({ body }) => body.toString()).join("\n") ?? "",
		"logs": JSON.stringify(loggedLines(state)),
		"the answer": JSON.stringify(state.answers),
	};
	const secrets: ReadonlyArray<readonly [string, string]> = [
		["the signing key", WEBHOOK_SECRET],
		["the timestamped source's signing key", TIMESTAMPED_SECRET],
		["a private body field", PRIVATE_FIELD],
		...state.sent.flatMap(({ body, signature }) => [
			["the raw body", body] as const,
			...(signature === null ? [] : [["the signature", signature] as const]),
		]),
	];
	const seen: Array<{ readonly data: string; readonly where: readonly string[] }> = [];
	for (const [secret, value] of secrets) {
		const where = Object.entries(places).flatMap(([place, captured]) => (captured.includes(value) ? [place] : []));
		if (where.length > 0) {
			seen.push({ data: secret, where });
		}
	}
	return seen;
}

export const collectTelemetry = Effect.fnUntraced(function* (state: InboxState) {
	state.receiver = yield* otlpReceiver();
});

export const exportedTelemetry = Effect.fnUntraced(function* (state: InboxState) {
	const receiver = state.receiver;
	if (receiver === undefined) {
		return yield* Effect.die(new Error("No telemetry collector is running"));
	}
	let completed = 0;
	yield* receiver.untilSpan(
		({ name }) => {
			completed += name === REQUEST_SPAN ? 1 : 0;
			return completed === state.answers.length;
		},
		{ name: "the completed webhook requests", timeout: "5 seconds" },
	);
	return receiver.requests.map(({ body }) => body.toString()).join("\n");
});

// What a failed request's span says about its failure, in the order the requests were sent.
export function failedRequests(state: InboxState) {
	return (state.receiver?.spans ?? []).flatMap(({ events, name, status }) =>
		name === REQUEST_SPAN && status.code === ERROR_STATUS ? [JSON.stringify({ events, status })] : [],
	);
}
