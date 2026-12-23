import { collectsSpans } from "#test/collectsSpans.ts";
import { definedModulesHost } from "#test/defined-modules/story.ts";

export const collector = definedModulesHost.trait("configured", "the host exports each span to a loopback OTLP collector as it ends", collectsSpans);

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
