import { Effect } from "effect";
import { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

export const collector = definedModulesHost.trait("configured", "the host exports each span to a loopback OTLP collector as it ends", (state) =>
	Effect.gen(function* () {
		const receiver = yield* otlpReceiver();
		state.collector = {
			untilSpan: (name) => receiver.untilSpan((span) => span.name === name, { name: `${name} span reaches the collector` }),
		};
		Object.assign(state.env, { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url });
	}),
);

export const loggingWebEffect = definedModulesHost.trait(
	"configured",
	"the Effect that gives webHost its options logs a password, a member's address and badge, forks a fiber that logs them once released, and keeps its context for a service to log through later",
	(state) => {
		state.construction.logs = true;
	},
);

export const badgeListed = definedModulesHost.trait("configured", "the application lists badge in sensitiveKeys", (state) => {
	state.sensitiveKeys = ["badge"];
});
