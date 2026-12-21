import { Schema } from "effect";
import { expect, it } from "vitest";
import { PushRegistration } from "#wire.ts";

const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";
const accepts = Schema.is(PushRegistration);

it("accepts an iPhone registration with its APNs environment and an Android one without", () => {
	expect(accepts({ apns: "production", key: KEY, platform: "ios", token: "a1b2" })).toBe(true);
	expect(accepts({ key: KEY, platform: "android", token: "fcm-token" })).toBe(true);
});

for (const [refused, registration] of [
	["an iPhone registration without its APNs environment", { key: KEY, platform: "ios", token: "a1b2" }],
	["a key of 31 bytes", { key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHg==", platform: "android", token: "fcm-token" }],
	[
		"a key of 32 bytes that is not canonical base64",
		{ key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh9=", platform: "android", token: "fcm-token" },
	],
	["an empty token", { key: KEY, platform: "android", token: "" }],
	["another platform", { key: KEY, platform: "web", token: "endpoint" }],
] as const) {
	it(`refuses ${refused}`, () => {
		expect(accepts(registration)).toBe(false);
	});
}
