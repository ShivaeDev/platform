import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { push } from "#test/push.ts";
import { withoutKeys } from "#test/traits.ts";

const FERN = { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" } as const;

push.it(
	"a deployment without the providers' keys fails each delivery for good and names the variable to set",
	[withoutKeys("production")],
	function* ({ deliver, deliveryTo, register, send }) {
		yield* register("alice", "alice's iPhone");
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* send("alice", FERN);

		yield* answered(deliver());

		yield* outcomes([
			["iPhone", () => deliveryTo("alice's iPhone"), "failed: APNs is not configured: set APNS_KEY"],
			["Android phone", () => deliveryTo("alice's tablet"), "failed: FCM is not configured: set FCM_SERVICE_ACCOUNT"],
		]);
	},
);

push.it(
	"a development process without the providers' keys prints the notification the phone would open",
	[withoutKeys("development")],
	function* ({ deliver, register, send, terminal }) {
		yield* register("alice", "alice's tablet", { platform: "android" });
		yield* send("alice", FERN);

		yield* deliver();

		expect(yield* terminal()).toBe("Push to android device of alice: Water the plants\nThe fern needs water\nOpens /notes/fern");
	},
);

push.it(
	"a missing or unusable setting stops the worker at startup with an error that names it and never shows a key",
	[],
	function* ({ startWorkerWith }) {
		const secret = "-----BEGIN PRIVATE KEY-----alice";
		function refusal(variable: string) {
			return new RegExp(`^configuration failed: (?![^]*alice)[^]*${variable}`, "u");
		}

		yield* outcomes([
			["unusable APNS_KEY", () => startWorkerWith({ "APNS_KEY": secret }), expect.stringMatching(refusal("APNS_KEY"))],
			[
				"unusable FCM_SERVICE_ACCOUNT",
				() => startWorkerWith({ "FCM_SERVICE_ACCOUNT": `{"private_key":"${secret}"}` }),
				expect.stringMatching(refusal("FCM_SERVICE_ACCOUNT")),
			],
			["no APNS_KEY_ID", () => startWorkerWith({ "APNS_KEY_ID": undefined }), expect.stringMatching(refusal("APNS_KEY_ID"))],
			["no APNS_TEAM_ID", () => startWorkerWith({ "APNS_TEAM_ID": undefined }), expect.stringMatching(refusal("APNS_TEAM_ID"))],
			["no APNS_TOPIC", () => startWorkerWith({ "APNS_TOPIC": undefined }), expect.stringMatching(refusal("APNS_TOPIC"))],
		]);
	},
);
