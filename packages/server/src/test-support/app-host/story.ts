import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { ConfigProvider, Effect, Latch, Layer } from "effect";
import { vi } from "vitest";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appHost.ts";
import { Calls, callHandlers, logsAsEvents } from "#test/app-host/calls.ts";
import { type CollectorOptions, collectsTraces } from "#test/app-host/collector.ts";
import { recordedReports } from "#test/app-host/recordedReports.ts";
import { type Gate, heldRoutes, routes } from "#test/app-host/routes.ts";
import { type HostState, newHost, start } from "#test/app-host/state.ts";
import { hostVerbs } from "#test/app-host/verbs.ts";

interface Served {
	readonly gate: Gate;
	maxBodySize?: number;
	services: Layer.Layer<never>;
}

function served({ gate, maxBodySize, services }: Served, reports: HostState["reported"]) {
	return appHost({
		config: { port: 0, sensitiveKeys: ["customerRef"], ...(maxBodySize === undefined ? {} : { maxBodySize }) },
		group: Calls,
		handlers: callHandlers,
		policy: "loopback",
		routes: Layer.merge(routes, heldRoutes(gate)),
		services,
	}).pipe(Layer.provide(recordedReports(reports)));
}

// An app without a database and without sign-in, whose calls and routes log, trace and fail with secrets in every place.
export const host = storyKit({
	after: { configured: start },
	clock: "test",
	*create() {
		const options: Served = { gate: { opened: yield* Latch.make(), reached: yield* Latch.make() }, services: Layer.empty };
		const reported: HostState["reported"] = [];
		return { ...(yield* newHost(() => served(options, reported))), gate: options.gate, options, reported };
	},
	inspect: ({ logs, url }) => ({ logs: logs.logs, url }),
	name: "app host",
	stages: ["configured"],
	verbs: hostVerbs,
});

export function collector(options?: CollectorOptions) {
	return host.trait("configured", "a collector receives the host's traces", (state) => collectsTraces(state, options));
}

export const collectorIsAway = host.trait("configured", "nobody listens at the address of the collector", ({ env }) => {
	Object.assign(env, { "OTEL_EXPORTER_OTLP_ENDPOINT": "http://127.0.0.1:1", "OTEL_EXPORTER_OTLP_HEADERS": "authorization=hidden-exporter-secret" });
});

export function takesMessagesOf(bytes: number) {
	return host.trait("configured", `the app takes messages of ${bytes} bytes at most`, ({ options }) => {
		options.maxBodySize = bytes;
	});
}

export const logsBecomeEvents = host.trait("configured", "the app's logs also become events of their span", ({ options }) => {
	options.services = logsAsEvents;
});

export function runsIn(mode: "development" | "production") {
	return host.trait("configured", `the app runs in ${mode}, in a folder of its own`, function* (state) {
		yield* Effect.acquireRelease(
			Effect.sync(() => {
				const folder = mkdtempSync(join(tmpdir(), "platform-local-host-"));
				mkdirSync(join(folder, "node_modules"));
				return { folder, workingDirectory: vi.spyOn(process, "cwd").mockReturnValue(folder) };
			}),
			({ folder, workingDirectory }) =>
				Effect.sync(() => {
					workingDirectory.mockRestore();
					rmSync(folder, { force: true, recursive: true });
				}),
		);
		state.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": mode }));
	});
}
