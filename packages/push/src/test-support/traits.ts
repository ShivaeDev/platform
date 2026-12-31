import { ConfigProvider, Effect, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { registerPhone } from "#test/phoneVerbs.ts";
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

export function appleTurnsAway(owner: string, phone: string, status: number, reason: string) {
	return push.trait("phones", `${owner} has an iPhone "${phone}", for which Apple answers ${status} ${reason} once`, (engine) =>
		Effect.gen(function* () {
			const { token } = yield* registerPhone(engine, owner, phone);
			yield* engine.apns.sandbox.answers(token, [{ kind: "answer", reason, status }]);
		}),
	);
}

export function googleTurnsAway(phone: string, reply: FakeHttpReply) {
	return push.trait("phones", `alice has an Android phone "${phone}", for which Google answers ${reply.status} once`, (engine) =>
		Effect.gen(function* () {
			const { token } = yield* registerPhone(engine, "alice", phone, { platform: "android" });
			yield* engine.fcm.answers(token, [reply]);
		}),
	);
}
