import { Effect, Exit, Fiber, Layer, Option, Tracer } from "effect";
import { redactRecord } from "@shivaedev/errors/redact.ts";
import { redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { type HostRedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { requestPathMask, requestTextMask } from "#requestPathMask.ts";

function redactLinks(values: readonly Tracer.SpanLink[], sensitive: SensitiveKey) {
	return values.map((link) => ({ ...link, attributes: redactRecord(link.attributes, sensitive) }));
}
// A span made while serving a request often repeats its path, in an attribute, an event or its failure, so each is masked with the
// path of the request whose fiber records it, whenever it is recorded.
function redactSpan(span: Tracer.Span, policy: HostRedactionPolicy) {
	const end = span.end.bind(span);
	const attribute = span.attribute.bind(span);
	const event = span.event.bind(span);
	const addLinks = span.addLinks.bind(span);
	function sensitive(): SensitiveKey {
		const base = redactionForTrace(policy, span.attributes.get("rpc.method"));
		const fiber = Fiber.getCurrent();
		return fiber === undefined ? base : requestPathMask(fiber.context, base);
	}
	function safeAttribute(key: string, value: unknown) {
		return attribute(key, redactRecord({ [key]: value }, sensitive())[key]);
	}
	return Object.assign(span, {
		addLinks: (values: readonly Tracer.SpanLink[]) => addLinks(redactLinks(values, sensitive())),
		attribute: safeAttribute,
		end: (time: bigint, exit: Exit.Exit<unknown, unknown>) => {
			for (const [key, value] of span.attributes) {
				safeAttribute(key, value);
			}
			end(time, Exit.isFailure(exit) ? Exit.failCause(redactDiagnosticCause(exit.cause, sensitive())) : exit);
		},
		event: (name: string, time: bigint, attributes?: Record<string, unknown>) => {
			const masked = sensitive();
			return event(redactText(name, masked), time, attributes && redactRecord(attributes, masked));
		},
	});
}
export function redactingTracer(sensitive: HostRedactionPolicy) {
	return Layer.effect(
		Tracer.Tracer,
		Effect.map(Tracer.Tracer, (tracer) =>
			Tracer.make({
				...tracer,
				span: (options) => {
					const method = Option.match(options.parent, {
						onNone: () => undefined,
						onSome: (parent) => (parent._tag === "Span" ? parent.attributes.get("rpc.method") : undefined),
					});
					const fiber = Fiber.getCurrent();
					const mask = fiber === undefined ? undefined : requestTextMask(fiber.context);
					const name = mask === undefined ? options.name : mask(options.name);
					const span = tracer.span({ ...options, links: redactLinks(options.links, redactionForTrace(sensitive, method)), name });
					if (typeof method === "string") {
						span.attribute("rpc.method", method);
					}
					return redactSpan(span, sensitive);
				},
			}),
		),
	);
}
