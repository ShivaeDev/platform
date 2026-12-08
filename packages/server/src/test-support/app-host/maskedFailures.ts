import { Layer } from "effect";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { appHost } from "#appHost.ts";
import { maskedFailureApi, maskedFailureHandlers } from "#test/app-host/maskedFailureApi.ts";
import { recordedReports } from "#test/app-host/recordedReports.ts";
import { host } from "#test/app-host/story.ts";

export const maskedFailures = host.trait("configured", "the RPC declares structured sensitive failure fields", (state) => {
	state.build = () =>
		appHost({ config: state.config, group: maskedFailureApi, handlers: maskedFailureHandlers, policy: "loopback", services: Layer.empty }).pipe(
			Layer.provide(recordedReports(state.reported)),
		);
});

function worded(unavailable: string, place: "beside" | "into") {
	const wording = Layer.succeed(BoundaryWording, { unavailable });
	return place === "into" ? maskedFailureHandlers.pipe(Layer.provide(wording)) : Layer.merge(maskedFailureHandlers, wording);
}

export function wordedHandlers(unavailable: string, place: "beside" | "into") {
	return host.trait("configured", `the application serves without appModules and provides its BoundaryWording ${place} its handlers`, (state) => {
		state.build = () =>
			appHost({
				config: state.config,
				group: maskedFailureApi,
				handlers: worded(unavailable, place),
				policy: "loopback",
				services: Layer.empty,
			}).pipe(Layer.provide(recordedReports(state.reported)));
	});
}
