import { Effect } from "effect";
import { afterEach } from "vitest";
import type { SpanRecorder } from "#server/spanRecorder.ts";
import { afterTracingApp } from "#test/afterTracingApp.ts";
import { noteLifetime } from "#test/lifetimeLog.ts";

let recorder: SpanRecorder | undefined;

afterTracingApp.it("boots and tears down a host", [], function* ({ keepsRecorder }) {
	yield* keepsRecorder((kept) => {
		recorder = kept;
	});
});

afterEach(async () => {
	for (const name of ["engine finalizer", "deployment finalizer", "ready finalizer", "host teardown"]) {
		const [span = "missing"] = recorder === undefined ? [] : await Effect.runPromise(recorder.spansNamed(name));
		await Effect.runPromise(noteLifetime(`${name}: ${span}`));
	}
});
