import { Cause, Exit, Option, type Tracer } from "effect";
import { failureOf } from "#test/failureOf.ts";

function outcomeOf({ status }: Tracer.NativeSpan): string {
	if (status._tag !== "Ended") {
		return "open";
	}
	return Exit.isSuccess(status.exit) ? "succeeded" : `failed with ${failureOf(Cause.squash(status.exit.cause))}`;
}

export function spanTree(spans: readonly Tracer.NativeSpan[]) {
	const traces = [...new Set(spans.map(({ traceId }) => traceId))];
	function nameOf({ spanId, traceId }: Tracer.AnySpan) {
		return spans.find((span) => span.spanId === spanId && span.traceId === traceId)?.name ?? `unknown span ${spanId}`;
	}
	return spans.map((span) => ({
		attributes: Object.fromEntries(span.attributes),
		events: span.events.map(([name]) => name),
		links: span.links.map((link) => nameOf(link.span)),
		name: span.name,
		outcome: outcomeOf(span),
		parent: Option.match(span.parent, { onNone: () => "no parent", onSome: nameOf }),
		trace: `trace ${traces.indexOf(span.traceId) + 1}`,
	}));
}
