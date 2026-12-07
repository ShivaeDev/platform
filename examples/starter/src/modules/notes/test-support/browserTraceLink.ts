import { DateTime, Effect, Layer } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { browserTracing } from "@shivaedev/react/client/adapters/browserTracing.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { type OtlpSpan, otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesHttp } from "#modules/notes/test-support/http.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { startHost } from "#test-support/host.ts";
import { configured, postgres } from "#test-support/postgres.ts";

const BROWSER_SPAN = "browser lists notes";
const SERVER_KIND = 2;

function serviceOf(span: OtlpSpan) {
	return span.resourceAttributes.find(({ key }) => key === "service.name")?.value.stringValue ?? "no service";
}

// The chain runs from the server's RPC span up through its parents to the trace's root, as the collector received them.
function ancestry(spans: readonly OtlpSpan[], from: OtlpSpan) {
	const chain: string[] = [];
	let span: OtlpSpan | undefined = from;
	while (span !== undefined) {
		chain.push(`${serviceOf(span)}: ${span.name}`);
		const parent: string | undefined = span.parentSpanId;
		span = parent === undefined || parent === "" ? undefined : spans.find(({ spanId }) => spanId === parent);
	}
	return chain;
}

export const browserTraceLink = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const receiver = yield* otlpReceiver();
		const host = yield* startHost({ otlpEndpoint: receiver.url });
		const { headers } = yield* mintUser(AppAuth, host, "alice");
		const client = yield* notesHttp(host.baseUrl, headers.get("cookie") ?? "", host.origin);
		const previousUrl = window.location.href;
		window.location.href = `${host.baseUrl}/`;
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				window.location.href = previousUrl;
			}),
		);
		const tracing = yield* Layer.build(browserTracing({ exportInterval: "1 hour", serviceName: "starter-browser" }));
		return { client, receiver, tracing };
	},
	inspect: ({ receiver }) => ({ spans: receiver.spans.map((span) => `${serviceOf(span)}: ${span.name}`) }),
	layer: postgres,
	name: "browser trace link",
	runIf: configured,
	stages: [],
	verbs: ({ client, receiver, tracing }, story) => ({
		listNotes: () => {
			story.tell("alice's page lists her notes inside a browser span");
			return client["notes.list"]().pipe(Effect.withSpan(BROWSER_SPAN), Effect.provide(tracing));
		},
		serverChain: () =>
			Effect.gen(function* () {
				story.tell("the page hides and the host's export interval passes");
				window.dispatchEvent(new Event("pagehide"));
				yield* TestClock.adjust("6 seconds");
				const browser = yield* receiver.untilSpan((span) => span.name === BROWSER_SPAN, { name: "the browser span" });
				const server = yield* receiver.untilSpan(
					(span) => span.traceId === browser.traceId && span.kind === SERVER_KIND && serviceOf(span) !== "starter-browser",
					{ name: "a server span in the browser's trace" },
				);
				return ancestry(receiver.spans, server);
			}),
	}),
});
