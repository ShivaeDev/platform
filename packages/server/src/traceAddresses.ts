import { Context, Effect, Option } from "effect";
import { HttpRouter, HttpServerRequest } from "effect/http";
import { maskedAddress, replaceWhole } from "@shivaedev/errors/maskedPath.ts";

const TRACES = 4096;
// A client chooses its own trace id, so one trace keeps a handful of paths; exports mask every address attribute whatever the book holds.
const PATHS_PER_TRACE = 8;

export interface TraceAddressBook {
	readonly mask: (traceId: string) => (text: string) => string;
	readonly record: (traceId: string, path: unknown, route: unknown) => void;
}

// A request's path names the visitor's records by their ids, and every span of its trace may repeat it, such as a not-found failure's
// report exported before the request's own span, which gets its address only when the response is sent. So the host records each
// request's path as it arrives, and every later export masks it.
export function traceAddresses(): TraceAddressBook {
	const paths = new Map<string, Map<string, string>>();
	return {
		mask: (traceId) => {
			const known = [...(paths.get(traceId) ?? [])].toSorted(([left], [right]) => right.length - left.length);
			return (text) => known.reduce((masked, [path, shown]) => replaceWhole(masked, path, shown), text);
		},
		record: (traceId, path, route) => {
			if (typeof path !== "string" || path === "" || path === "/") {
				return;
			}
			const trace = paths.get(traceId) ?? new Map<string, string>();
			if (trace.size >= PATHS_PER_TRACE && !trace.has(path)) {
				return;
			}
			trace.set(path, maskedAddress(path, typeof route === "string" ? route : undefined));
			if (!paths.has(traceId)) {
				paths.set(traceId, trace);
			}
			if (paths.size > TRACES) {
				paths.delete(paths.keys().next().value ?? "");
			}
		},
	};
}

export const TraceAddresses = Context.Reference<TraceAddressBook>("@shivaedev/server/TraceAddresses", {
	defaultValue: () => ({ mask: () => (text) => text, record: () => undefined }),
});

export const recordTraceAddress = HttpRouter.middleware(
	(effect) =>
		Effect.gen(function* () {
			const span = yield* Effect.option(Effect.currentSpan);
			if (Option.isSome(span)) {
				const request = yield* HttpServerRequest.HttpServerRequest;
				(yield* TraceAddresses).record(span.value.traceId, new URL(request.url, "http://host.invalid").pathname, undefined);
			}
			return yield* effect;
		}),
	{ global: true },
);
