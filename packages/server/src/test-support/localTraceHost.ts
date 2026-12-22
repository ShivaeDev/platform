import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { ConfigProvider, Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { vi } from "vitest";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostOptions } from "#test/app-host/story.ts";
import { hostVerbs } from "#test/app-host/verbs.ts";
import { readLocalTraces } from "#test/localTraces.ts";

export const localTraceHost = storyKit({
	...hostOptions(),
	*create() {
		const state = yield* hostOptions().create();
		const application = mkdtempSync(join(tmpdir(), "platform-local-host-"));
		mkdirSync(join(application, "node_modules"));
		const workingDirectory = vi.spyOn(process, "cwd").mockReturnValue(application);
		state.cleanup.push(() => {
			workingDirectory.mockRestore();
			rmSync(application, { force: true, recursive: true });
		});
		state.env = { "PLATFORM_TRACE_INDEXED_ATTRIBUTES": "orderId, privateField" };
		state.config.sensitiveKeys = ["privateField"];
		state.routes = HttpRouter.add(
			"GET",
			"/checkout",
			Effect.gen(function* () {
				yield* Effect.annotateCurrentSpan({ orderId: "order-42", privateField: "hidden-span" });
				yield* Effect.logInfo("password=hidden-log").pipe(Effect.annotateLogs({ privateField: "hidden-annotation" }));
				return HttpServerResponse.text("saved");
			}).pipe(Effect.withSpan("checkout")),
		);
		return { ...state, path: join(application, "node_modules", ".cache", "@shivaedev", "server", "traces.db") };
	},
	name: "locally traced app host",
	verbs: (state, story) => ({
		...hostVerbs(state, story),
		storedTraces: () => Effect.sync(() => readLocalTraces(state.path)),
		traceStore: () => Effect.sync(() => (existsSync(state.path) ? "in node_modules" : "none")),
	}),
});

export function nodeEnvironment(mode: "development" | "production") {
	return localTraceHost.trait("configured", `the application runs with NODE_ENV=${mode}`, (state) => {
		state.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": mode }));
	});
}
