import { expect } from "vitest";
import { push } from "#test/push.ts";
import { configured, deployedWithout, developmentWithout } from "#test/traits.ts";

for (const { platform, phone, variable, reason } of [
	{ phone: "alice's iPhone", platform: "ios", reason: "APNs is not configured: set APNS_KEY", variable: "APNS_KEY" },
	{ phone: "alice's tablet", platform: "android", reason: "FCM is not configured: set FCM_SERVICE_ACCOUNT", variable: "FCM_SERVICE_ACCOUNT" },
] as const) {
	push.it(
		`a deployment without ${variable} fails a delivery to ${phone} for good with "${reason}"`,
		[deployedWithout(variable)],
		function* ({ deliver, failedDeliveries, register, send }) {
			yield* register("alice", phone, platform);
			yield* send("alice", { body: "The fern needs water", title: "Water the plants" });

			yield* deliver();

			expect(yield* failedDeliveries()).toStrictEqual([reason]);
		},
	);
}

push.it(
	"a development process without FCM_SERVICE_ACCOUNT prints the notification an Android phone would open in the terminal",
	[developmentWithout("FCM_SERVICE_ACCOUNT")],
	function* ({ deliver, register, send, terminal }) {
		yield* register("alice", "alice's tablet", "android");
		yield* send("alice", { body: "The fern needs water", route: "/notes/fern", title: "Water the plants" });

		yield* deliver();

		expect(yield* terminal()).toBe("Push to android device of alice: Water the plants\nThe fern needs water\nOpens /notes/fern");
	},
);

for (const { value, variable } of [
	{ value: "not a key", variable: "APNS_KEY" },
	{ value: '{"project_id":"notes-example"}', variable: "FCM_SERVICE_ACCOUNT" },
] as const) {
	push.it(
		`an unusable ${variable} stops the worker at startup with an error that names ${variable} and leaves out its value`,
		[configured(variable, value)],
		function* ({ startWorker }) {
			const startup = yield* startWorker();

			expect(startup).toContain(variable);
			expect(startup).not.toContain(value);
		},
	);
}

for (const variable of ["APNS_KEY_ID", "APNS_TEAM_ID", "APNS_TOPIC"] as const) {
	push.it(
		`APNS_KEY without ${variable} stops the worker at startup with an error that names ${variable}`,
		[developmentWithout(variable)],
		function* ({ startWorker }) {
			expect(yield* startWorker()).toMatch(new RegExp(`^configuration failed: .*${variable}`, "su"));
		},
	);
}
