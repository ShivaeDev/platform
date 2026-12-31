import { Effect, Exit, Fiber, Layer, Option, Predicate, Tracer } from "effect";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { redactRecord } from "@shivaedev/errors/redact.ts";
import { redactDiagnosticCause } from "@shivaedev/errors/redactCause.ts";
import { redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { type HostRedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { ADDRESS_KEYS } from "#redactAttributes.ts";
import { requestPathMask } from "#requestPathMask.ts";

function maskHere(policy: HostRedactionPolicy, rpcMethod: unknown): SensitiveKey {
	const sensitive = redactionForTrace(policy, rpcMethod);
	const fiber = Fiber.getCurrent();
	return fiber === undefined ? sensitive : requestPathMask(fiber.context, sensitive);
}
// An address shows its ids masked, because a span made outside a request carries addresses that no request path masks.
function redactValues(values: Readonly<Record<string, unknown>>, sensitive: SensitiveKey, route?: unknown) {
	function shown(value: unknown): unknown {
		if (Array.isArray(value)) {
			return value.map(shown);
		}
		return Predicate.isString(value) ? maskedAddress(value, Predicate.isString(route) ? route : undefined) : value;
	}
	return redactRecord(
		Object.fromEntries(Object.entries(values).map(([key, value]) => [key, ADDRESS_KEYS.has(key) ? shown(value) : value])),
		sensitive,
	);
}
function redactLinks(values: readonly Tracer.SpanLink[], sensitive: SensitiveKey) {
	return values.map((link) => ({ ...link, attributes: redactValues(link.attributes, sensitive) }));
}
// Each part is masked with the path of the request whose fiber records it, whenever it is recorded, because it often repeats that path.
// A server span's client address is the visitor's own, so it is left out.
function redactSpan(span: Tracer.Span, policy: HostRedactionPolicy) {
	const end = span.end.bind(span);
	const attribute = span.attribute.bind(span);
	const event = span.event.bind(span);
	const addLinks = span.addLinks.bind(span);
	function sensitive() {
		return maskHere(policy, span.attributes.get("rpc.method"));
	}
	function safeAttribute(key: string, value: unknown) {
		if (key !== "client.address" || span.kind !== "server") {
			attribute(key, redactValues({ [key]: value }, sensitive(), span.attributes.get("http.route"))[key]);
		}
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
			event(redactText(name, masked), time, attributes && redactValues(attributes, masked));
		},
	});
}
export function redactingTracer(policy: HostRedactionPolicy) {
	return Layer.effect(
		Tracer.Tracer,
		Effect.map(Tracer.Tracer, (tracer) =>
			Tracer.make({
				...tracer,
				span: (options) => {
					const parent = Option.getOrUndefined(options.parent);
					const method = parent?._tag === "Span" ? parent.attributes.get("rpc.method") : undefined;
					const sensitive = maskHere(policy, method);
					const span = tracer.span({ ...options, links: redactLinks(options.links, sensitive), name: redactText(options.name, sensitive) });
					if (Predicate.isString(method)) {
						span.attribute("rpc.method", method);
					}
					return redactSpan(span, policy);
				},
			}),
		),
	);
}
