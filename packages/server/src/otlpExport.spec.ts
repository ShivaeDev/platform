import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { environment, host, startupFails } from "#test/app-host/story.ts";

const described = {
	"OTEL_EXPORTER_OTLP_HEADERS": "x-collector-token=collector%20secret",
	"OTEL_RESOURCE_ATTRIBUTES": "deployment.environment=local,service.name=resource-name",
	"OTEL_SERVICE_NAME": "host-test",
	"OTEL_SERVICE_VERSION": "1.2.3",
};

for (const { contentType, endpoint, name, path, protocol } of [
	{ contentType: "application/x-protobuf", endpoint: "base", name: "protobuf under its base endpoint", path: "/base/v1/traces", protocol: {} },
	{
		contentType: "application/json",
		endpoint: "traces",
		name: "JSON at its traces endpoint",
		path: "/custom",
		protocol: { "OTEL_EXPORTER_OTLP_PROTOCOL": "http/protobuf", "OTEL_EXPORTER_OTLP_TRACES_PROTOCOL": "http/json" },
	},
] as const) {
	host.it(
		`within five seconds the collector receives a running host's spans as ${name}, with its header and the service's name and version`,
		[collector({ endpoint, env: { ...described, ...protocol } })],
		function* ({ exportArrives, exportedResource, exportIntervalPasses, exports, ping }) {
			yield* ping();

			yield* exportIntervalPasses("5 seconds");
			yield* exportArrives("POST /rpc");

			yield* outcomes([
				["exports", () => exports(), [{ contentType, path, token: "collector secret" }]],
				["service", () => exportedResource(), { "deployment.environment": "local", "service.name": "host-test", "service.version": "1.2.3" }],
			]);
		},
	);
}

host.it("a request answered just before shutdown still reaches the collector", [collector()], function* ({ close, exportedSpanNames, ping }) {
	yield* ping();

	yield* close();

	expect(yield* exportedSpanNames()).toContain("POST /rpc");
});

const accepted = HttpStatus.fromLiteral("OK");
const refused = HttpStatus.fromLiteral("BadRequest");
const refusal = {
	annotations: { "otlp.response": "Unsupported content type; token=<redacted>", "otlp.status": refused },
	message: "OTLP trace export failed",
};
const secretHeader = { "OTEL_EXPORTER_OTLP_HEADERS": "authorization=hidden-exporter-secret" };

host.it(
	"a collector that refuses exports costs no request its answer, and is logged once until it recovers, without secrets",
	[
		collector({
			answer: "Unsupported content type; token=hidden-collector-token",
			env: secretHeader,
			status: (attempt) => [refused, refused, accepted, refused][attempt - 1],
		}),
	],
	function* ({ collectorAnswers, exporterPausePasses, exportWarnings, flushedPing, logMentions }) {
		const first = yield* flushedPing();
		yield* exporterPausePasses();
		const second = yield* flushedPing();
		expect([first, second]).toStrictEqual(["pong", "pong"]);
		yield* outcomes([
			["collector answers", () => collectorAnswers(), [refused, refused]],
			["warnings", () => exportWarnings(), [refusal]],
		]);

		yield* exporterPausePasses();
		yield* flushedPing();
		yield* flushedPing();
		yield* outcomes([
			["collector answers", () => collectorAnswers(), [refused, refused, accepted, refused]],
			["warnings", () => exportWarnings(), [refusal, refusal]],
			["logged secrets", () => logMentions("hidden-exporter-secret", "hidden-collector-token"), []],
		]);
	},
);

host.it(
	"a collector that drops each connection costs no request its answer and is logged once, without secrets",
	[collector({ drops: true, env: secretHeader })],
	function* ({ exporterPausePasses, exportWarnings, flushedPing, logMentions }) {
		const first = yield* flushedPing();
		yield* exporterPausePasses();
		const second = yield* flushedPing();

		expect([first, second]).toStrictEqual(["pong", "pong"]);
		yield* outcomes([
			["warnings", () => exportWarnings(), [{ annotations: { "otlp.failure": "TransportError" }, message: "OTLP trace export failed" }]],
			["logged secrets", () => logMentions("hidden-exporter-secret"), []],
		]);
	},
);

const stalledCollector = collector({
	env: {
		"OTEL_BSP_EXPORT_TIMEOUT": "2000",
		"OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1",
		"OTEL_EXPORTER_OTLP_TIMEOUT": "60000",
		"OTEL_EXPORTER_OTLP_TRACES_TIMEOUT": "4000",
	},
	status: () => undefined,
});

host.it(
	"a collector that never answers holds up no request, and the host logs the timeout once",
	[stalledCollector],
	function* ({ exportWarnings, firstExportArrives, ping, exportTimeoutPasses }) {
		yield* ping();
		yield* firstExportArrives();

		expect(yield* ping()).toBe("pong");
		yield* exportTimeoutPasses("4 seconds");

		expect(yield* exportWarnings()).toMatchObject([{ annotations: { "otlp.failure": "TransportError" }, message: "OTLP trace export failed" }]);
	},
);

host.it(
	"a collector that never answers holds up shutdown only until the export timeout passes",
	[stalledCollector],
	function* ({ ping, shutdownBegins, shutdownProgress, shutdownTimeoutPasses }) {
		yield* ping();
		yield* shutdownBegins();
		expect(yield* shutdownProgress()).toBe("still shutting down");

		yield* shutdownTimeoutPasses("2 seconds");

		expect(yield* shutdownProgress()).toBe("shut down");
	},
);

for (const { env, message, setting } of [
	{
		env: { "OTEL_EXPORTER_OTLP_ENDPOINT": "localhost:4318" },
		message: 'OTEL_EXPORTER_OTLP_ENDPOINT holds "localhost:4318"; it needs an http or https URL',
		setting: "an endpoint without http://",
	},
	{
		env: { "OTEL_EXPORTER_OTLP_ENDPOINT": "http://127.0.0.1:1", "OTEL_EXPORTER_OTLP_PROTOCOL": "grpc" },
		message: 'OTEL_EXPORTER_OTLP_PROTOCOL holds "grpc"; it needs "http/protobuf" | "http/json"',
		setting: "the grpc protocol",
	},
]) {
	host.it(`${setting} stops the start and names the setting`, [startupFails, environment(env)], function* ({ startup, startupFailureMessage }) {
		yield* outcomes([
			["startup", () => startup(), "failed with wrong setting"],
			["message", () => startupFailureMessage(), message],
		]);
	});
}
