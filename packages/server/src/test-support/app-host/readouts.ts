import { inspect } from "node:util";
import { Cause, Effect, Option, Predicate } from "effect";
import type { RecordedLog } from "@shivaedev/test-story/server/logRecorder.ts";
import type { OtlpSpan } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { collectorOf } from "#test/app-host/collector.ts";
import type { HostState } from "#test/app-host/state.ts";
import { spanAttributes } from "#test/spanAttributes.ts";

const KINDS = ["unset", "internal", "server", "client", "producer", "consumer"];
const STATUSES = ["unset", "ok", "error"];

function spanWords({
	attributes,
	droppedAttributesCount,
	events,
	kind,
	name,
	parentSpanId,
	resourceAttributes,
	spanId,
	startTimeUnixNano,
	status,
	traceId,
}: OtlpSpan) {
	return {
		attributes: spanAttributes(attributes),
		droppedAttributesCount,
		events: events.map((event) => ({ attributes: spanAttributes(event.attributes), name: event.name })),
		kind: KINDS[kind],
		name,
		parentSpanId,
		resource: spanAttributes(resourceAttributes),
		spanId,
		startTimeUnixNano,
		status: STATUSES[status.code],
		traceId,
	};
}

// What a story can read of a process, wherever its kit started it.
export interface Observed {
	readonly answers: readonly string[];
	readonly collector?: HostState["collector"] | undefined;
	readonly logs: { readonly logs: readonly RecordedLog[] };
	readonly reported: readonly Cause.Cause<unknown>[];
}

export interface LogQuery {
	readonly level?: string;
	readonly message?: string;
	readonly method?: string;
}

export function logsOf(host: Observed, { level, message = "", method }: LogQuery = {}) {
	return host.logs.logs
		.map(({ annotations, cause, level: at, logSpans, message: said }) => {
			const parts = Array.isArray(said) ? said : [said];
			return {
				annotations,
				details: Object.assign({}, ...parts.filter(Predicate.isObject)),
				level: at,
				logSpans,
				message: parts.filter((part) => !Predicate.isObject(part)).join(" "),
				reason: Cause.pretty(cause),
			};
		})
		.filter(
			(log) =>
				(level ?? log.level) === log.level
				&& log.message.includes(message)
				&& (method ?? log.annotations["rpc.method"]) === log.annotations["rpc.method"],
		);
}

export function readouts(host: Observed) {
	function said() {
		return Object.entries({
			answer: host.answers.join("\n"),
			log: inspect(host.logs.logs, { depth: 20, maxStringLength: null }),
			report: host.reported.map((cause) => `${Cause.pretty(cause)}\n${inspect(cause, { depth: 20 })}`).join("\n"),
			trace: (host.collector?.requests ?? []).map(({ body }) => body.toString()).join("\n"),
		});
	}
	return {
		collected: () => Effect.sync(() => collectorOf(host).requests.map(({ headers, path }) => ({ headers, path }))),
		leaks: (...secrets: readonly string[]) =>
			Effect.sync(() =>
				said().flatMap(([place, text]) => secrets.filter((secret) => text.includes(secret)).map((secret) => `${secret} in the ${place}`)),
			),
		logs: (query?: LogQuery) => Effect.sync(() => logsOf(host, query)),
		reports: () => Effect.sync(() => host.reported.map((cause) => Option.getOrElse(Cause.findErrorOption(cause), () => Cause.squash(cause)))),
		// The places in which every one of the texts is said: the answer, the log, the error report and the trace.
		saidIn: (...texts: readonly string[]) =>
			Effect.sync(() =>
				said()
					.filter(([, text]) => texts.every((each) => text.includes(each)))
					.map(([place]) => place),
			),
		spans: (name?: string) => Effect.sync(() => (host.collector?.spans ?? []).map(spanWords).filter((span) => (name ?? span.name) === span.name)),
	};
}
