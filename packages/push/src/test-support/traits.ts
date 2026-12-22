import { ConfigProvider, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { push } from "#test/push.ts";

export const providers = push.trait("transport", "the worker sends through APNs and FCM with the app's keys", (engine) => {
	engine.transport = "providers";
});

export function withoutKeys(environment: "development" | "production") {
	return push.trait("transport", `a ${environment} process runs the worker without APNS_KEY and FCM_SERVICE_ACCOUNT`, (engine) => {
		engine.transport = "providers";
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": environment }));
		engine.environment = {};
	});
}
