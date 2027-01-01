import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector, collectorIsAway, host } from "#test/app-host/story.ts";

const described = {
	"OTEL_EXPORTER_OTLP_HEADERS": "x-collector-token=collector%20secret",
	"OTEL_RESOURCE_ATTRIBUTES": "deployment.environment=local,service.name=resource-name",
	"OTEL_SERVICE_NAME": "host-test",
	"OTEL_SERVICE_VERSION": "1.2.3",
};

for (const { contentType, name, protocol } of [
	{ contentType: "application/x-protobuf", name: "protobuf", protocol: {} },
	{ contentType: "application/json", name: "JSON", protocol: { "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" } },
]) {
	host.it(
		`within five seconds the collector receives a running host's spans as ${name}, with its header and the service's name and version`,
		[collector({ env: { ...described, ...protocol } })],
		function* ({ calls, collected, spans, tracesWithin }) {
			yield* calls(({ echo }) => echo({ text: "hello" }));

			yield* tracesWithin("5 seconds");

			yield* outcomes([
				[
					"export",
					() => collected(),
					[{ headers: { "content-type": contentType, "x-collector-token": "collector secret" }, path: "/base/v1/traces" }],
				],
				[
					"service",
					() => spans("POST /rpc"),
					[{ resource: { "deployment.environment": "local", "service.name": "host-test", "service.version": "1.2.3" } }],
				],
			]);
		},
	);
}

host.it("a request answered just before shutdown still reaches the collector", [collector()], function* ({ calls, spans, stops }) {
	yield* calls(({ echo }) => echo({ text: "hello" }));

	yield* stops();

	yield* outcomes([["span", () => spans("POST /rpc"), [{ kind: "server" }]]]);
});

const [accepted, refused] = [HttpStatus.fromLiteral("OK"), HttpStatus.fromLiteral("BadRequest")];

host.it(
	"a collector that refuses exports costs no request its answer, and is logged once until it recovers, without secrets",
	[
		collector({
			answer: "Unsupported content type; token=hidden-collector-token",
			env: { "OTEL_EXPORTER_OTLP_HEADERS": "authorization=hidden-exporter-secret" },
			status: (attempt) => [refused, refused, accepted, refused][attempt - 1],
		}),
	],
	function* ({ calls, collected, flushes, leaks, logs, timePasses }) {
		const refusal = {
			annotations: { "otlp.response": "Unsupported content type; token=<redacted>", "otlp.status": refused },
			message: "OTLP trace export failed",
		};
		const exported = { path: "/base/v1/traces" };
		for (const text of ["first", "second"]) {
			expect(yield* calls(({ echo }) => echo({ text }))).toBe(text);
			yield* flushes();
			yield* timePasses("1 minute");
		}
		yield* outcomes([
			["exports", () => collected(), [exported, exported]],
			["warnings", () => logs({ level: "Warn" }), [refusal]],
		]);

		for (const text of ["third", "fourth"]) {
			yield* calls(({ echo }) => echo({ text }));
			yield* flushes();
		}
		yield* outcomes([
			["exports", () => collected(), [exported, exported, exported, exported]],
			["warnings", () => logs({ level: "Warn" }), [refusal, refusal]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a collector that is away costs no request its answer and is logged once, without secrets",
	[collectorIsAway],
	function* ({ calls, flushes, leaks, logs, timePasses }) {
		for (const text of ["first", "second"]) {
			expect(yield* calls(({ echo }) => echo({ text }))).toBe(text);
			yield* flushes();
			yield* timePasses("1 minute");
		}

		yield* outcomes([
			["warnings", () => logs({ level: "Warn" }), [{ annotations: { "otlp.failure": "TransportError" }, message: "OTLP trace export failed" }]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

const silentCollector = collector({
	env: { "OTEL_BSP_EXPORT_TIMEOUT": "2000", "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_TIMEOUT": "4000" },
	status: () => undefined,
});

host.it(
	"a collector that never answers holds up no request, and the host logs the timeout once",
	[silentCollector],
	function* ({ calls, collectorTimesOut, logs }) {
		yield* calls(({ echo }) => echo({ text: "first" }));

		yield* collectorTimesOut("4 seconds");

		yield* outcomes([
			["the next call", () => calls(({ echo }) => echo({ text: "second" })), "second"],
			["warnings", () => logs({ level: "Warn" }), [{ annotations: { "otlp.failure": "TransportError" }, message: "OTLP trace export failed" }]],
		]);
	},
);

host.it(
	"a collector that never answers holds up shutdown only until the export timeout passes",
	[silentCollector],
	function* ({ calls, stopsWhileCollectorIsSilent }) {
		yield* calls(({ echo }) => echo({ text: "hello" }));

		expect(yield* stopsWhileCollectorIsSilent("2 seconds")).toStrictEqual(["still stopping", "stopped"]);
	},
);
