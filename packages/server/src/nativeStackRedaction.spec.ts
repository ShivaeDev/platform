import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { nativeStackDiagnostics, publicStackDiagnostics } from "#test/app-host/nativeStackDiagnostics.ts";
import { host } from "#test/app-host/story.ts";

const kept = { "@shivaedev/server/publicReasonNote": "public reason detail" };

for (const protocol of ["http/json", "http/protobuf"]) {
	host.it(
		`when stacks are public, a ten-frame native stack chain reaches the reported cause and the ${protocol} export`,
		[collector({ env: { "OTEL_EXPORTER_OTLP_PROTOCOL": protocol } }), publicStackDiagnostics],
		function* ({ callRpc, close, exportMentions, reportMentions }) {
			yield* callRpc("nativeStack", { depth: 10, kind: "interruption", marker: "public-frame" });

			yield* close();

			yield* outcomes([
				["exported frames", () => exportMentions("public-frame-9", "public-frame-2"), ["public-frame-9", "public-frame-2"]],
				["reported frames", () => reportMentions("public-frame-9", "public-frame-2"), ["public-frame-9", "public-frame-2"]],
			]);
		},
	);
}

// The RPC cannot carry InternalServerError, so the RPC server also reports the boundary's answer as an encode failure.
const encodeFailure = { annotations: {}, reason: "defect" };

for (const [kind, reasons] of [
	["defect", [{ annotations: kept, reason: "defect" }, encodeFailure]],
	["interruption", [{ annotations: kept, reason: "defect" }, { annotations: kept, reason: "interruption by fiber 123" }, encodeFailure]],
] as const) {
	host.it(
		`a sensitive stack drops the native stack annotations from a reported ${kind} but keeps its reasons and public notes`,
		[nativeStackDiagnostics],
		function* ({ callRpc, reportedReasons }) {
			yield* callRpc("nativeStack", { fiberId: 123, kind, marker: "private-native-stack-marker" });

			expect(yield* reportedReasons()).toStrictEqual(reasons);
		},
	);
	for (const protocol of ["http/json", "http/protobuf"]) {
		host.it(
			`a sensitive stack keeps the ${protocol} exception event of a ${kind} without its native frames`,
			[collector({ env: { "OTEL_EXPORTER_OTLP_PROTOCOL": protocol } }), nativeStackDiagnostics],
			function* ({ callRpc, close, exceptionStack, exportMentions }) {
				yield* callRpc("nativeStack", { fiberId: 123, kind, marker: "private-native-stack-marker" });

				yield* close();

				yield* outcomes([
					["exception stack", () => exceptionStack("nativeStack"), expect.stringContaining("public defect")],
					["leaked frames", () => exportMentions("private-native-stack-marker"), []],
				]);
			},
		);
	}
}
