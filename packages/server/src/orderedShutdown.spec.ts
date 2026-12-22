import { expect } from "vitest";
import { atMost } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { orderedShutdownHost } from "#test/app-host/orderedShutdownHost.ts";
import { DRAINING_MILLIS } from "#test/app-host/ShutdownApi.ts";

orderedShutdownHost.it(
	"SIGTERM closes the open pages, then the database, then the spans, whose collector gets the last one although it answers nothing, all in the time the host is given",
	[],
	function* ({ exportedDrainSpans, finalizers, launch, openWebSocket, shutdownDuration, sigterm }) {
		yield* launch();
		yield* openWebSocket();
		expect(yield* finalizers()).toStrictEqual([]);

		yield* sigterm();

		yield* outcomes([
			["what closed, in order", () => finalizers(), ["WebSockets", "database", "exporter"]],
			["the spans the collector received", () => exportedDrainSpans(), ["websocket drain"]],
			["the milliseconds it took", () => shutdownDuration(), atMost(DRAINING_MILLIS)],
		]);
	},
);
