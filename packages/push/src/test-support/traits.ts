import { ConfigProvider, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { push } from "#test/push.ts";

export const providers = push.trait("transport", "the worker sends through APNs and FCM with the app's keys", (engine) => {
	engine.transport = "providers";
});

export function deployedWithout(variable: "APNS_KEY" | "FCM_SERVICE_ACCOUNT") {
	return push.trait("transport", `a deployment runs the worker without ${variable}`, (engine) => {
		engine.transport = "providers";
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" }));
		const { [variable]: _left, ...rest } = engine.environment;
		engine.environment = rest;
	});
}

export function developmentWithout(variable: "APNS_KEY" | "APNS_KEY_ID" | "APNS_TEAM_ID" | "APNS_TOPIC" | "FCM_SERVICE_ACCOUNT") {
	return push.trait("transport", `a development process runs the worker without ${variable}`, (engine) => {
		engine.transport = "providers";
		engine.process = Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "development" }));
		const { [variable]: _left, ...rest } = engine.environment;
		engine.environment = rest;
	});
}

export function configured(variable: "APNS_KEY" | "FCM_SERVICE_ACCOUNT", value: string) {
	return push.trait("transport", `the worker's ${variable} holds "${value}"`, (engine) => {
		engine.transport = "providers";
		engine.environment = { ...engine.environment, [variable]: value };
	});
}
