import { Layer } from "effect";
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
