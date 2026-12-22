import { Schema } from "effect";
import { expect, it } from "vitest";
import { PushRegistration } from "#wire.ts";

const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";

it.each([
	["an iPhone with its APNs environment", { apns: "production", key: KEY, platform: "ios", token: "a1b2" }, true],
	["an Android phone", { key: KEY, platform: "android", token: "fcm-token" }, true],
	["an iPhone without its APNs environment", { key: KEY, platform: "ios", token: "a1b2" }, false],
	["a key of 31 bytes", { key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHg==", platform: "android", token: "fcm-token" }, false],
	["a key that is not canonical base64", { key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh9=", platform: "android", token: "fcm-token" }, false],
	["an empty token", { key: KEY, platform: "android", token: "" }, false],
	["another platform", { key: KEY, platform: "web", token: "endpoint" }, false],
])("a registration of %s is accepted: %#", (_label, registration, accepted) => {
	expect(Schema.is(PushRegistration)(registration)).toBe(accepted);
});
