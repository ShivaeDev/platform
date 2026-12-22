import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { otlpReadoutApp } from "#test/otlpReadoutApp.ts";

const json = otlpReadoutApp(false);
const protobuf = otlpReadoutApp(true);
const inFlight = otlpReadoutApp(false, true);
const postgres = otlpReadoutApp(true, false, true);

for (const app of [json, protobuf]) {
	app.it(
		"finds a leaked secret wherever an export carries it, however it is encoded, and not a redacted one",
		[],
		function* ({ exportsMetadata, exportsSecret, flush, tracesForm, tracesSecret, tracesSecretEvent, tracesUrl }) {
			yield* tracesSecret("redacted credential", true);
			yield* tracesSecret('leaked "credential"\n雪', false);
			yield* tracesUrl("https://app.example/?credential=query%20%22credential%22%2B%26%E9%9B%AA");
			yield* tracesForm("credential=form+%27credential%27%7E%26%E9%9B%AA");
			yield* tracesSecretEvent('event "secret"\n雪');
			yield* flush();
			yield* exportsMetadata({ 'provider "key"': 'metadata "secret"\n雪' });

			yield* outcomes([
				["redacted", () => exportsSecret("redacted credential"), false],
				["an attribute", () => exportsSecret('leaked "credential"\n雪'), true],
				["a query string", () => exportsSecret('query "credential"+&雪'), true],
				["a form", () => exportsSecret("form 'credential'~&雪"), true],
				["an event", () => exportsSecret('event "secret"\n雪'), true],
				["a key outside the spans", () => exportsSecret('provider "key"'), true],
				["a value outside the spans", () => exportsSecret('metadata "secret"\n雪'), true],
			]);
		},
	);
}

inFlight.it(
	"flush waits for the exports in flight, and each failure is read once with its service, operation, message and type",
	[],
	function* ({ errors, flush, reports, reportsStatus }) {
		const storage = { message: "Document storage is unavailable", operation: "save document", service: "story-readouts", type: "Error" };
		yield* reports("Document storage is unavailable", "story-readouts");
		yield* flush();
		expect(yield* errors()).toStrictEqual([storage]);

		yield* reports("Document indexing is unavailable", "document-worker");
		yield* flush();
		yield* reportsStatus("send email", "Mailbox is unavailable", "email-worker");
		yield* reportsStatus("sync documents");

		expect(yield* errors()).toStrictEqual([
			storage,
			{ message: "Document indexing is unavailable", operation: "save document", service: "document-worker", type: "Error" },
			{ message: "Mailbox is unavailable", operation: "send email", service: "email-worker", type: undefined },
			{ message: "sync documents", operation: "sync documents", service: undefined, type: undefined },
		]);
	},
);

json.it("keeps repeated queries from older exporters in received order", [], function* ({ flush, queries, tracesLegacyQuery }) {
	yield* tracesLegacyQuery("SELECT title FROM documents");
	yield* tracesLegacyQuery("SELECT title FROM documents");
	yield* flush();

	expect(yield* queries()).toStrictEqual(["SELECT title FROM documents", "SELECT title FROM documents"]);
});

postgres.it("reads the queries traced by a real PostgreSQL client", [], function* ({ flush, queries, runQuery }) {
	yield* runQuery();
	yield* flush();

	expect(yield* queries()).toStrictEqual(["SELECT 'story query' AS title"]);
});

json.it("records logs as span events only inside the tracing scope", [], function* ({ closesTracing, flush, logs, tracedLogs, untracedLogEvents }) {
	expect(yield* untracedLogEvents()).toStrictEqual([]);
	yield* logs("document saved");
	yield* flush();
	expect(yield* tracedLogs()).toStrictEqual(["document saved"]);

	yield* closesTracing();

	expect(yield* untracedLogEvents()).toStrictEqual([]);
});

json.it(
	"flushes the exporter of an application host, or says that the host has none",
	[],
	function* ({ flushesHost, flushingHostWithoutExporter, hostServes, spanNames }) {
		yield* hostServes("checkout");

		yield* flushesHost();

		yield* outcomes([
			["spans", () => spanNames(), ["checkout"]],
			["a host without an endpoint", () => flushingHostWithoutExporter(), "died: The host's context carries no OTLP exporter to flush."],
		]);
	},
);
